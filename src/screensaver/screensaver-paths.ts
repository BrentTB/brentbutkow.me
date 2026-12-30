import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { routePaths } from '../routes/routes.paths'

/** Only a list of links, unlike the games on it. */
const GAMES_LIST = `${routePaths.funStuff}${funStuffSubRoutes.games}`

/**
 * Whether the screensaver may start by itself here. The pages under Fun Stuff are games, simulations and
 * video, which people watch without touching anything.
 */
export const screensaverStartsAt = (pathname: string): boolean =>
  pathname.replace(/\/+$/, '') === GAMES_LIST ||
  (!pathname.startsWith(`${routePaths.funStuff}/`) && !pathname.startsWith(routePaths.admin))
