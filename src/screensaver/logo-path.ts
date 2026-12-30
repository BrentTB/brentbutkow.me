import { SITE_URL } from '../routes/routes.meta'
import { routePaths } from '../routes/routes.paths'
import { toTerminalPath } from '../utils/terminal-path'

/** The most characters that still read well in the oval. */
export const MAX_LOGO_PATH = 28

/**
 * What the oval under ~bb says: the page the screensaver started on. Home is only `~`, so it gets the
 * site's address, and a path too long for the oval keeps its last part.
 */
export function logoPath(pathname: string): string {
  if (pathname === routePaths.home) return new URL(SITE_URL).host
  const path = toTerminalPath(pathname)
  if (path.length <= MAX_LOGO_PATH) return path
  const start = '~/…/'
  const last = path.slice(path.lastIndexOf('/') + 1)
  return start + last.slice(0, MAX_LOGO_PATH - start.length)
}
