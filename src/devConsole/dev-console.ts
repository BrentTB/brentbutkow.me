import { Cheat, cheatForCode, CHEATS_REFUSED } from '../cheats/cheat-codes'

export type DevConsoleContext = {
  isFunMode: boolean
  /** Null Space keeps the cheats to itself. */
  cheatsWorkHere: boolean
  pickJoke: () => string
  openContact: () => void
  downloadCv: () => boolean
  toggleFun: () => void
  activateCheat: (cheat: Cheat) => void
}

export const GREETING = {
  title: '~bb',
  body: "Hi. If you're reading this, we should probably talk.\nType brent.help() to see what works in here.",
}

export const HELP = [
  'brent.hire()          opens the contact page',
  'brent.cv()            downloads my CV',
  'brent.joke()          one dad joke, on the house',
  'brent.fun()           flips Fun mode',
  "brent.cheat('CODE')   if you know one",
].join('\n')

/**
 * The `brent` object in the browser console. Every call returns the line the console prints. `context`
 * is read on each call, so the answers follow the page and mode the visitor is on.
 */
export function createDevConsole(context: () => DevConsoleContext) {
  return {
    help: () => HELP,
    hire: () => {
      context().openContact()
      return 'Opening the contact page. Good choice.'
    },
    cv: () => (context().downloadCv() ? 'Downloading my CV.' : "There's no CV to download yet."),
    joke: () => context().pickJoke(),
    fun: () => {
      const { isFunMode, toggleFun } = context()
      toggleFun()
      return isFunMode ? 'Back to business.' : 'Fun mode on. Things may wobble.'
    },
    // Typed by hand into a console, so it could be given anything.
    cheat: (code?: unknown) => {
      const { isFunMode, cheatsWorkHere, activateCheat } = context()
      if (typeof code !== 'string') return "It needs a code, like brent.cheat('CODE')."
      const cheat = cheatForCode(code)
      if (!cheat) return "That's not one of them."
      if (!isFunMode) return `${CHEATS_REFUSED} Try brent.fun() first.`
      if (!cheatsWorkHere) return 'Not in Null Space. You have to earn that one.'
      activateCheat(cheat)
      return 'cheat activated'
    },
  }
}
