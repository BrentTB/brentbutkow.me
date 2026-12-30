import { isAlive, listProcesses } from '../processes/processes'
import { Cheat, cheatForCode, refusalOf } from '../cheats/cheat-codes'
import {
  endsChain,
  needsScreen,
  runSiteAction,
  Site,
} from '../pages/Home/components/Terminal/terminal-actions'
import {
  CHAIN_ERROR,
  cheatReply,
  execute,
  splitChain,
  TerminalAction,
  TerminalActionType,
  TerminalContext,
} from '../pages/Home/components/Terminal/terminal-engine'

export type DevConsoleContext = Omit<TerminalContext, 'pickJoke' | 'listProcesses' | 'isAlive'> & {
  /** Null Space keeps the cheats to itself. */
  cheatsWorkHere: boolean
  pickJoke: (isFunMode: boolean) => string
  site: Site
  openContact: () => void
  downloadCv: () => boolean
  activateCheat: (cheat: Cheat) => void
  onTerminalUsed: () => void
}

export const GREETING = {
  title: '~bb',
  body: "Hi. If you're reading this, we'd probably get along.\nSomething interesting might happen if you type brent.help()",
}

const tryFun = (refusal: string): string => `${refusal} Try brent.fun() first.`
const NOT_IN_NULL_SPACE = 'Not in Null Space. You have to earn that one.'
export const NEEDS_SCREEN = 'That one only works in the real terminal, on the home page.'

/** Firefox prints a returned string in quotes, which would push only its first line out of place. */
const block = (lines: string[]): string =>
  lines.length > 1 ? `\n${lines.join('\n')}` : (lines[0] ?? '')

export const HELP = block([
  'brent.hire()               opens the contact page',
  'brent.cv()                 downloads my CV',
  'brent.joke()               one dad joke, on the house',
  'brent.fun()                flips Fun mode',
  "brent.cheat('CODE')        if you know one",
  "brent.terminal('command')  runs anything the home page terminal can",
])

const cheatActions: TerminalActionType[] = [
  TerminalActionType.cheat,
  TerminalActionType.loadShedding,
]

const isCheating = ({ type }: TerminalAction): boolean => cheatActions.includes(type)

/** Runs a line as the home terminal would, and returns everything it printed. */
function runLine(line: string, context: DevConsoleContext): string {
  const commands = splitChain(line)
  if (commands.includes('')) return line.trim() ? CHAIN_ERROR : ''
  const printed: string[] = []
  // Flipping the mode only reaches the page after this call, so the rest of the line keeps its own count.
  let { isFunMode } = context
  for (const command of commands) {
    const result = execute(command, {
      ...context,
      isFunMode,
      pickJoke: () => context.pickJoke(isFunMode),
      listProcesses: () => listProcesses(isFunMode),
      isAlive,
    })
    if (needsScreen(result.action)) {
      printed.push(NEEDS_SCREEN)
      break
    }
    if (isCheating(result.action) && !context.cheatsWorkHere) {
      printed.push(NOT_IN_NULL_SPACE)
      break
    }
    printed.push(...(result.offersFun ? result.output.map(tryFun) : result.output))
    runSiteAction(result.action, context.site)
    if (result.action.type === TerminalActionType.toggleFun) isFunMode = !isFunMode
    if (endsChain(result)) break
  }
  return block(printed)
}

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
    joke: () => {
      const { pickJoke, isFunMode } = context()
      return pickJoke(isFunMode)
    },
    fun: () => {
      const { isFunMode, site } = context()
      site.toggleFun()
      return isFunMode ? 'Back to business.' : 'Fun mode on. Things may wobble.'
    },
    // Typed by hand into a console, so it could be given anything.
    cheat: (code?: unknown) => {
      const { isFunMode, cheatsWorkHere, activateCheat, isCheatOn } = context()
      if (typeof code !== 'string') return "It needs a code, like brent.cheat('CODE')."
      const cheat = cheatForCode(code)
      if (!cheat) return "That's not one of them."
      if (!isFunMode) return tryFun(refusalOf(cheat).text)
      if (!cheatsWorkHere) return NOT_IN_NULL_SPACE
      const wasOn = isCheatOn(cheat)
      activateCheat(cheat)
      return cheatReply(cheat, wasOn)
    },
    terminal: (line?: unknown) => {
      if (typeof line !== 'string') return "It needs a command, like brent.terminal('ls')."
      context().onTerminalUsed()
      return runLine(line, context())
    },
  }
}
