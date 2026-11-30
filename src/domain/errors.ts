export function describeFailure(what: string, detail: string, recovery: string): string {
  const reason = detail.trim().replace(/[.\s]+$/, '')

  return reason ? `${what} (${reason}). ${recovery}` : `${what}. ${recovery}`
}
