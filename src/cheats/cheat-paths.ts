import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'

const NULL_SPACE_PATH = `${routePaths.funStuff}${funStuffSubRoutes.games}${gamesSubRoutes.nullSpace}`

/** Whether cheats work on this page. Null Space plays with letter keys, so they belong to the game there. */
export const cheatsWorkAt = (pathname: string): boolean => !pathname.startsWith(NULL_SPACE_PATH)
