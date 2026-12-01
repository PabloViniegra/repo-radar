// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { GitHubError } from '@/services/github/client'
import { createQueryClient } from './client'

describe('createQueryClient', () => {
  it('keeps retrying a failed sync while the window is unfocused', async () => {
    const client = createQueryClient(() => undefined)
    let calls = 0

    window.dispatchEvent(new Event('blur'))

    const result = await client.fetchQuery({
      queryKey: ['retry-while-blurred'],
      retryDelay: 0,
      queryFn: () => {
        calls += 1

        if (calls === 1) throw new GitHubError('offline', "Offline: can't reach api.github.com")

        return 'synced'
      },
    })

    expect(result).toBe('synced')
    expect(calls).toBe(2)
  })
})
