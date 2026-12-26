import { isPlainObject, isString } from '@/domain/guards'
import type { RateLimit, SyncError } from '@/domain/types'

const API = 'https://api.github.com'

export class GitHubError extends Error {
  constructor(
    public kind: SyncError['kind'],
    message: string,
    public resetAt?: string,
  ) {
    super(message)
    this.name = 'GitHubError'
  }
}

export function toSyncError(cause: Error): SyncError {
  if (!(cause instanceof GitHubError)) return { kind: 'other', message: cause.message }

  if (cause.kind === 'rate-limit') return { kind: 'rate-limit', message: cause.message, resetAt: cause.resetAt }

  return { kind: cause.kind, message: cause.message }
}

function headers(token: string, extra: Record<string, string> = {}): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
    Accept: 'application/vnd.github+json',
    ...extra,
  }
}

function resetFrom(res: Response): string | undefined {
  const reset = res.headers.get('x-ratelimit-reset')

  return reset ? new Date(Number(reset) * 1000).toISOString() : undefined
}

const SECONDARY_LIMIT_WAIT_SECONDS = 60

// A secondary limit can hit with quota left, so `x-ratelimit-remaining` alone does not reveal it.
function limitedUntil(res: Response): string | undefined {
  const retryAfter = Number(res.headers.get('retry-after'))

  if (retryAfter > 0) return new Date(Date.now() + retryAfter * 1000).toISOString()

  if (res.headers.get('x-ratelimit-remaining') === '0') return resetFrom(res)

  return new Date(Date.now() + SECONDARY_LIMIT_WAIT_SECONDS * 1000).toISOString()
}

function isRateLimited(res: Response): boolean {
  if (res.status === 429) return true

  return res.status === 403 && (res.headers.has('retry-after') || res.headers.get('x-ratelimit-remaining') === '0')
}

export function isErrorBody(value: unknown): value is { message: string } {
  return isPlainObject(value) && 'message' in value && isString(value.message) && value.message.length > 0
}

async function request(
  token: string,
  path: string,
  init: Omit<RequestInit, 'headers'> = {},
  extraHeaders: Record<string, string> = {},
): Promise<Response> {
  let res: Response

  try {
    // GitHub sends `max-age=60`; revalidating keeps post-mutation refetches fresh while 304s stay free of rate limit.
    res = await fetch(`${API}${path}`, { ...init, cache: 'no-cache', headers: headers(token, extraHeaders) })
  } catch {
    // fetch only rejects on network failure (offline, DNS, CSP).
    throw new GitHubError('offline', 'Sin conexión: no se puede conectar con api.github.com')
  }

  if (res.status === 401) {
    throw new GitHubError('auth', 'Token caducado o revocado. Vuelve a conectar con GitHub.')
  }

  if (isRateLimited(res)) {
    throw new GitHubError('rate-limit', 'Límite de la API alcanzado', limitedUntil(res))
  }

  if (!res.ok) {
    let message = `GitHub respondió con ${res.status}`

    try {
      const body: unknown = await res.json()

      if (isErrorBody(body)) message = body.message
    } catch {
      /* non-JSON body */
    }

    // GitHub can omit every rate-limit header on a secondary limit and only say so in the message.
    if (res.status === 403 && /secondary rate limit/i.test(message)) {
      throw new GitHubError('rate-limit', 'Límite de la API alcanzado', limitedUntil(res))
    }

    throw new GitHubError('other', message)
  }

  return res
}

interface GraphQLIssue {
  type?: string
  message: string
  path?: (string | number)[]
}

interface GraphQLResponse<T> {
  data?: T
  errors?: GraphQLIssue[]
}

type GraphQLVariables = Record<string, string | number | boolean | null | string[]>

interface GraphQLOptions {
  /** Mutations must fail on any error: GitHub reports a rejected mutation as partial data with a null payload. */
  strict?: boolean
  onPartialErrors?: (errors: readonly GraphQLIssue[]) => void
}

export async function graphql<T>(token: string, query: string, variables: GraphQLVariables = {}, { strict = false, onPartialErrors }: GraphQLOptions = {}): Promise<T> {
  const res = await request(
    token,
    '/graphql',
    { method: 'POST', body: JSON.stringify({ query, variables }) },
    { 'Content-Type': 'application/json' },
  )

  // SAFETY: T is the caller's declared shape for the query it sent, fixed by GitHub's GraphQL schema.
  const body = (await res.json()) as GraphQLResponse<T>

  if (body.errors?.length) {
    const rate = body.errors.find((e) => e.type === 'RATE_LIMITED')

    if (rate) throw new GitHubError('rate-limit', 'Límite de GraphQL alcanzado', resetFrom(res))

    // Partial data is acceptable (e.g. one org with SAML enforcement); only fail if nothing came back.
    if (strict || !body.data) throw new GitHubError('other', body.errors[0].message)
    onPartialErrors?.(body.errors)
    console.warn('[github] partial GraphQL errors', body.errors)
  }

  if (!body.data) throw new GitHubError('other', 'Respuesta vacía de GitHub')

  return body.data
}

export async function post(token: string, path: string): Promise<void> {
  await request(token, path, { method: 'POST' })
}

export interface RestResult<T> {
  data: T
  rateLimit: RateLimit | null
  /** Classic tokens only; fine-grained tokens omit the header. */
  oauthScopes: string | null
}

export async function rest<T>(token: string, path: string): Promise<RestResult<T>> {
  const res = await request(token, path)
  const remaining = res.headers.get('x-ratelimit-remaining')
  const limit = res.headers.get('x-ratelimit-limit')

  // SAFETY: T is the caller's declared shape for the documented REST endpoint it requested.
  const data = (await res.json()) as T

  return {
    data,
    rateLimit:
      remaining && limit
        ? { remaining: Number(remaining), limit: Number(limit), resetAt: resetFrom(res) ?? new Date().toISOString() }
        : null,
    oauthScopes: res.headers.get('x-oauth-scopes'),
  }
}

/** Run async tasks with a concurrency cap (keeps us polite with the API). */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = []
  let cursor = 0

  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++
      results[index] = await fn(items[index])
    }
  })

  await Promise.all(workers)

  return results
}
