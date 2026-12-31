import { activateCheat } from '../../../../cheats/cheat-store'
import { explodePage } from '../../../../explodedView/exploded-store'
import { isGrappleOut, startGrapple, stopGrapple } from '../../../../grapple/grapple-store'
import { openMaze } from '../../../../maze/maze-store'
import { endLoadShedding, startLoadShedding } from '../../../../loadShedding/outage-store'
import { killProcess } from '../../../../processes/processes'
import { startScreensaver } from '../../../../screensaver/screensaver-store'
import { downloadCv } from '../../../../utils/download-cv'
import { queueEyebrowText } from '../../eyebrow-queue'
import { TerminalAction, TerminalActionType, TerminalResult } from './terminal-engine'

/** The parts of the app a command reaches, whichever console it was typed into. */
export type Site = {
  goTo: (path: string) => void
  goBack: () => void
  toggleFun: () => void
}

const screenActions: TerminalActionType[] = [
  TerminalActionType.animate,
  TerminalActionType.toggleFullscreen,
  TerminalActionType.matrix,
  TerminalActionType.clear,
  TerminalActionType.exit,
]

/** Whether an action changes the terminal itself, so it means nothing without one on screen. */
export const needsScreen = ({ type }: TerminalAction): boolean => screenActions.includes(type)

const pageActions: TerminalActionType[] = [TerminalActionType.navigate, TerminalActionType.back]

/** Whether a chain of commands ends here: one failed, or the page is about to change. */
export const endsChain = ({ action, failed }: TerminalResult): boolean =>
  !!failed || pageActions.includes(action.type)

// An anchor click, not window.open: a real user-initiated navigation that popup blockers allow
// (window.open with a features string reads as a popup and gets blocked on deployed origins, even
// though localhost lets it through). Mirrors SafeLink and the CV download.
function openInNewTab(url: string) {
  const link = document.createElement('a')
  link.href = url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.click()
}

/** Carries out what a command does to the site. The terminal looks after what it does to itself. */
export function runSiteAction(
  { type, path, text, cheat, process, stage }: TerminalAction,
  site: Site
) {
  switch (type) {
    case TerminalActionType.navigate:
      if (path) site.goTo(path)
      break
    case TerminalActionType.back:
      site.goBack()
      break
    case TerminalActionType.openExternal:
      if (path) openInNewTab(path)
      break
    case TerminalActionType.setEyebrow:
      if (text) queueEyebrowText(text)
      break
    case TerminalActionType.toggleFun:
      site.toggleFun()
      break
    case TerminalActionType.downloadCv:
      downloadCv()
      break
    case TerminalActionType.screensaver:
      startScreensaver()
      break
    case TerminalActionType.kill:
      if (process) killProcess(process)
      break
    case TerminalActionType.loadShedding:
      if (stage) startLoadShedding(stage)
      else endLoadShedding()
      break
    case TerminalActionType.maze:
      openMaze()
      break
    case TerminalActionType.explode:
      explodePage()
      break
    case TerminalActionType.grapple:
      if (isGrappleOut()) stopGrapple()
      else startGrapple()
      break
    case TerminalActionType.cheat:
      if (cheat) activateCheat(cheat)
      break
  }
}
