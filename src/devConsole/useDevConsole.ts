import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { unlock, VisitorAchievement } from '../achievements/visitor-achievements'
import { cheatsWorkAt } from '../cheats/cheat-paths'
import { isCheatOn } from '../cheats/cheat-state'
import { activateCheat, getCheatState } from '../cheats/cheat-store'
import { useFunMode } from '../contexts/useFunMode'
import { cvHref } from '../data/cv'
import { isJokeAllowed, jokes } from '../data/jokes'
import { routePaths } from '../routes/routes.paths'
import { downloadCv } from '../utils/download-cv'
import { createShuffledCycle } from '../utils/shuffled-cycle'
import { createDevConsole, DevConsoleContext, GREETING } from './dev-console'

declare global {
  interface Window {
    brent?: ReturnType<typeof createDevConsole>
  }
}

const TITLE_STYLE = 'font: 700 40px "IBM Plex Mono", monospace; color: #e9b872'
const BODY_STYLE = 'font: 14px "IBM Plex Mono", monospace'

let greeted = false

/** Says hello in the browser console, once a page load, and puts `brent` there to play with. */
export function useDevConsole() {
  const { isFunMode, setIsFunMode } = useFunMode()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const contextRef = useRef<Omit<DevConsoleContext, 'pickJoke'>>()

  useEffect(() => {
    contextRef.current = {
      isFunMode,
      cheatsWorkHere: cheatsWorkAt(pathname),
      pathname,
      cvHref,
      isCheatOn: (cheat) => isCheatOn(getCheatState(), cheat),
      site: {
        goTo: (path) => navigate(path),
        goBack: () => navigate(-1),
        toggleFun: () => setIsFunMode((current) => !current),
      },
      openContact: () => navigate(routePaths.contact),
      downloadCv,
      activateCheat,
      onTerminalUsed: () => unlock(VisitorAchievement.usedTerminal),
    }
  })

  useEffect(() => {
    const jokeCycle = createShuffledCycle(jokes)
    window.brent = createDevConsole(() => ({
      ...contextRef.current!,
      pickJoke: (isFunMode) => jokeCycle.next((joke) => isJokeAllowed(joke, isFunMode))?.joke ?? '',
    }))
    if (!greeted) {
      greeted = true
      console.log(`%c${GREETING.title}%c\n${GREETING.body}`, TITLE_STYLE, BODY_STYLE)
    }
    return () => {
      delete window.brent
    }
  }, [])
}
