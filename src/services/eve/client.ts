import { Client } from 'eve/client'
import { describeFailure } from '@/domain/errors'
import { normalizeEveUrl } from '@/domain/eve'

export type EveHealthStatus =
  | { ok: true; agentName?: string; version?: string }
  | { ok: false; message: string }

export type TokenReader = () => Promise<string | null>

export function buildEveHeaders(readToken: TokenReader): () => Promise<Readonly<Record<string, string>>> {
  return async (): Promise<Readonly<Record<string, string>>> => {
    const token = await readToken()

    if (token) return { Authorization: `Bearer ${token}` }

    return {}
  }
}

export async function checkEveHealth(baseUrl: string, readToken: TokenReader): Promise<EveHealthStatus> {
  const normalized = normalizeEveUrl(baseUrl)

  if (!normalized) {
    return { ok: false, message: 'URL del agente no válida (usa https:// o http://localhost).' }
  }

  try {
    const client = new Client({
      baseUrl: normalized,
      headers: buildEveHeaders(readToken),
    })

    await client.health()

    try {
      const info = await client.info()

      return {
        ok: true,
        agentName: info.agent?.name,
        version: String(info.version),
      }
    } catch {
      // /info can require stricter auth than /health; healthy is still a valid connection check.
      return { ok: true }
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : ''
    const message = describeFailure('No se pudo conectar con Eve', detail, 'Revisa la dirección, la clave y tu conexión.')

    return { ok: false, message }
  }
}
