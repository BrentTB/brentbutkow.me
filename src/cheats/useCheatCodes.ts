import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isTypingTarget } from '../components/utils/is-typing-target'
import { useFunMode } from '../contexts/useFunMode'
import { funStuffSubRoutes } from '../pages/FunStuff/data'
import { gamesSubRoutes } from '../pages/FunStuff/subpages/Games/data'
import { routePaths } from '../routes/routes.paths'
import { cheatAtEndOf, codeCharacter, endsWithArrowCode, LONGEST_CODE } from './cheat-codes'
import { activateCheat, activateRandomCheat } from './cheat-store'

const NULL_SPACE_PATH = `${routePaths.funStuff}${funStuffSubRoutes.games}${gamesSubRoutes.nullSpace}`

/** Listens for cheat codes typed anywhere on the page, outside form fields. */
export function useCheatCodes() {
  const { isFunMode } = useFunMode()
  const { pathname } = useLocation()
  // Null Space plays with letter keys, so they belong to the game there.
  const enabled = !pathname.startsWith(NULL_SPACE_PATH)

  useEffect(() => {
    if (!enabled) return
    let trail = ''
    const onKeyDown = (event: KeyboardEvent) => {
      // A widget that used the key (arrowing between tabs, say) has already prevented its default.
      if (event.defaultPrevented || event.repeat || isTypingTarget(event.target)) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const character = codeCharacter(event.key)
      if (!character) return
      trail = (trail + character).slice(-LONGEST_CODE)

      const cheat = cheatAtEndOf(trail, isFunMode)
      if (cheat) activateCheat(cheat)
      else if (endsWithArrowCode(trail)) activateRandomCheat(isFunMode)
      else return
      trail = ''
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, isFunMode])
}
