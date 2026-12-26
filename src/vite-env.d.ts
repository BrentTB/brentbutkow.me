/// <reference types="vite/client" />

// Merges with vite/client's ImportMetaEnv (which keeps its string index signature),
// so this just adds a typed key without affecting other VITE_* vars.
interface ImportMetaEnv {
  readonly VITE_API_URL?: string
  /** Set by vite.config.ts `define` — the year the bundle was built. */
  readonly VITE_BUILD_YEAR: string
  /** Set by vite.config.ts `define` — the end of the build month, as `year * 12 + month`. */
  readonly VITE_BUILD_MONTH: string
}
