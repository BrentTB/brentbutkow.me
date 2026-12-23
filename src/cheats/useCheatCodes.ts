import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { isTypingTarget } from '../components/utils/is-typing-target'
import { useFunMode } from '../contexts/useFunMode'
import { cheatAtEndOf, codeCharacter, endsWithArrowCode, LONGEST_CODE } from './cheat-codes'
import { cheatsWorkAt } from './cheat-paths'
import { refuseCheat } from './cheat-state'
import { activateCheat, activateRandomCheat, updateCheatState } from './cheat-store'

/**
 * Listens for cheat codes typed anywhere on the page, outside form fields. They run in Fun mode, and
 * get turned down in Professional.
 */
export function useCheatCodes() {
  const { isFunMode } = useFunMode()
  const { pathname } = useLocation()
  const enabled = cheatsWorkAt(pathname)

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

      const cheat = cheatAtEndOf(trail)
      if (!cheat && !endsWithArrowCode(trail)) return
      trail = ''
      if (!isFunMode) updateCheatState((current) => refuseCheat(current, cheat))
      else if (cheat) activateCheat(cheat)
      else activateRandomCheat()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [enabled, isFunMode])
}
