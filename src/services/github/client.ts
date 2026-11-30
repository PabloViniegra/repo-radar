import type { RateLimit, SyncError } from '@/domain/types'

const API = 'https://api.github.com'

/** Error thrown by the client, already classified for the UI. */
export class GitHubError extends Error implements SyncError {
  constructor(
    public kind: SyncError['kind'],
    message: string,
    public resetAt?: string,
  ) {
    super(message)
    this.name = 'GitHubError'
  }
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

async function request(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response
  try {
    res = await fetch(`${API}${path}`, { ...init, headers: headers(token, init.headers as Record<string, string>) })
  } catch {
    // fetch only rejects on network failure (offline, DNS, CSP).
    throw new GitHubError('offline', 'Offline — unable to reach api.github.com')
  }

  if (res.status === 401) {
    throw new GitHubError('auth', 'Token expired or revoked — reconnect GitHub')
  }
  if ((res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0') {
    throw new GitHubError('rate-limit', 'Rate limit reached', resetFrom(res))
  }
  if (!res.ok) {
    let message = `GitHub responded ${res.status}`
    try {
      const body = (await res.json()) as { message?: string }
      if (body.message) message = body.message
    } catch {
      /* non-JSON body */
    }
    throw new GitHubError('other', message)
  }
  return res
}

interface GraphQLResponse<T> {
  data?: T
  errors?: { type?: string; message: string }[]
}

export async function graphql<T>(token: string, query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const res = await request(token, '/graphql', {
    method: 'POST',
    body: JSON.stringify({ query, variables }),
    headers: { 'Content-Type': 'application/json' },
  })
  const body = (await res.json()) as GraphQLResponse<T>

  if (body.errors?.length) {
    const rate = body.errors.find((e) => e.type === 'RATE_LIMITED')
    if (rate) throw new GitHubError('rate-limit', 'GraphQL rate limit reached', resetFrom(res))
    // Partial data is acceptable (e.g. one org with SAML enforcement); only fail if nothing came back.
    if (!body.data) throw new GitHubError('other', body.errors[0].message)
    console.warn('[github] partial GraphQL errors', body.errors)
  }
  if (!body.data) throw new GitHubError('other', 'Empty response from GitHub')
  return body.data
}

export async function rest<T>(token: string, path: string): Promise<{ data: T; rateLimit: RateLimit | null }> {
  const res = await request(token, path)
  const remaining = res.headers.get('x-ratelimit-remaining')
  const limit = res.headers.get('x-ratelimit-limit')
  return {
    data: (await res.json()) as T,
    rateLimit:
      remaining && limit
        ? { remaining: Number(remaining), limit: Number(limit), resetAt: resetFrom(res) ?? new Date().toISOString() }
        : null,
  }
}

/** Run async tasks with a concurrency cap (keeps us polite with the API). */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length)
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
