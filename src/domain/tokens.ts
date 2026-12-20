export const REQUIRED_SCOPES = ['repo', 'read:org'] as const

export type RequiredScope = (typeof REQUIRED_SCOPES)[number]

// GitHub treats a broader scope as granting the narrower ones it contains.
const SATISFIED_BY: Record<RequiredScope, readonly string[]> = {
  repo: ['repo'],
  'read:org': ['read:org', 'write:org', 'admin:org'],
}

/**
 * Scopes a classic token lacks, from its `X-OAuth-Scopes` header.
 * Fine-grained tokens send no header, so there is nothing to compare.
 */
export function missingScopes(header: string | null): RequiredScope[] {
  if (header === null) return []

  const granted = new Set(header.split(',').map((scope) => scope.trim()).filter(Boolean))

  return REQUIRED_SCOPES.filter((scope) => !SATISFIED_BY[scope].some((s) => granted.has(s)))
}

export function isFineGrainedToken(token: string): boolean {
  return token.trim().startsWith('github_pat_')
}
