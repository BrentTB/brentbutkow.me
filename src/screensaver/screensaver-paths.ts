import { routePaths } from '../routes/routes.paths'

/**
 * Whether the screensaver may start by itself here. The pages under Fun Stuff are games, simulations and
 * video, which people watch without touching anything.
 */
export const screensaverStartsAt = (pathname: string): boolean =>
  !pathname.startsWith(`${routePaths.funStuff}/`) && !pathname.startsWith(routePaths.admin)
