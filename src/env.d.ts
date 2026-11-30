/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GITHUB_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

// Only toSVG() is used; the package ships no typings.
declare module '@primer/octicons' {
  interface Octicon {
    toSVG(options?: { width?: number; height?: number; 'aria-label'?: string }): string
  }

  const octicons: Partial<Record<string, Octicon>>
  export default octicons
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'

  const component: DefineComponent<object, object, unknown>
  export default component
}
