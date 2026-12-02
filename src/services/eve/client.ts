import { Client } from 'eve/client'
import { describeFailure } from '@/domain/errors'
import { normalizeEveUrl } from '@/domain/eve'
import { EVE_KEY_ENV } from '@/domain/eveSetup'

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

export interface EveHealthOptions {
  requireAuth?: boolean
}

export async function checkEveHealth(baseUrl: string, readToken: TokenReader, { requireAuth = false }: EveHealthOptions = {}): Promise<EveHealthStatus> {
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
    } catch (err) {
      if (requireAuth) {
        const detail = err instanceof Error ? err.message : ''

        return { ok: false, message: describeFailure('El servidor responde pero rechazó la clave', detail, `Comprueba que coincide con ${EVE_KEY_ENV} y que volviste a desplegar.`) }
      }

      // /info can require stricter auth than /health; healthy is still a valid connection check.
      return { ok: true }
    }
  } catch (err) {
    const detail = err instanceof Error ? err.message : ''
    const message = describeFailure('No se pudo conectar con Eve', detail, 'Revisa la dirección, la clave y tu conexión.')

    return { ok: false, message }
  }
}
