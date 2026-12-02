export const EVE_AUTH_DOCS_URL = 'https://eve.dev/docs/guides/auth-and-route-protection'

export const EVE_KEY_ENV = 'REPO_RADAR_KEY'

export interface EveSetupStep {
  id: string
  title: string
  detail: string
  command: string
}

export const EVE_SETUP_STEPS: readonly EveSetupStep[] = [
  {
    id: 'init',
    title: 'Crea el agente',
    detail: 'Genera el proyecto y abre la terminal de Eve para elegir modelo y credenciales.',
    command: 'npx eve@latest init repo-radar-agent',
  },
  {
    id: 'link',
    title: 'Vincúlalo a Vercel',
    detail: 'Desde la carpeta del agente, crea o elige el proyecto de Vercel donde vivirá.',
    command: 'npx eve link',
  },
  {
    id: 'key',
    title: 'Genera la clave',
    detail: `Guarda el resultado como variable ${EVE_KEY_ENV} en ese proyecto (Settings → Environment Variables) y acéptala en agent/channels/eve.ts.`,
    command: 'openssl rand -hex 32',
  },
  {
    id: 'deploy',
    title: 'Despliega',
    detail: 'Copia la dirección https:// que imprime al terminar. Vuelve a desplegar si cambias la variable.',
    command: 'npx eve deploy',
  },
]

export const EVE_CHANNEL_SNIPPET = `import { eveChannel } from 'eve/channels/eve'
import { extractBearerToken, localDev, withAuthChallenges } from 'eve/channels/auth'

const repoRadar = withAuthChallenges((request: Request) => {
  const key = process.env.${EVE_KEY_ENV}
  const token = extractBearerToken(request.headers.get('authorization'))

  return key && token === key
    ? { attributes: {}, authenticator: 'repo-radar', principalId: 'repo-radar', principalType: 'service' as const }
    : null
}, [{ scheme: 'Bearer' }])

export default eveChannel({ auth: [repoRadar, localDev()] })
`

export interface EveOnboardingInput {
  done: boolean
  tokenLoaded: boolean
  hasToken: boolean
}

export function shouldOfferEveOnboarding({ done, tokenLoaded, hasToken }: EveOnboardingInput): boolean {
  return !done && tokenLoaded && !hasToken
}

export interface EveTokenChangeInput {
  done: boolean
  hasToken: boolean
  dialogOpen: boolean
}

// A key saved outside the open dialog means the user already set Eve up, so removing it later must not reopen the guide.
export function eveOnboardingDoneAfterTokenChange({ done, hasToken, dialogOpen }: EveTokenChangeInput): boolean {
  return done || (hasToken && !dialogOpen)
}
