import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFunMode } from '../../../../contexts/useFunMode'
import { isJokeAllowed, jokes } from '../../../../data/jokes'
import { Joke } from '../../../../data/jokes.types'
import { createShuffledCycle, ShuffledCycle } from '../../../../utils/shuffled-cycle'
import { cvHref } from '../../../../data/cv'
import { isCheatOn } from '../../../../cheats/cheat-state'
import { SWITCH_TO_FUN } from '../../../../components/CheatHud/SwitchToFun'
import { getCheatState } from '../../../../cheats/cheat-store'
import { TRAIN_DURATION_MS } from './ascii'
import { endsChain, runSiteAction, Site } from './terminal-actions'
import {
  CHAIN_ERROR,
  completions,
  execute,
  FUN_MODE_COMMAND,
  joinChain,
  splitChain,
  TerminalActionType,
} from './terminal-engine'
import { routePaths } from '../../../../routes/routes.paths'
import { isAlive, listProcesses } from '../../../../processes/processes'
import { unlock, VisitorAchievement } from '../../../../achievements/visitor-achievements'

export const TerminalLineKind = {
  command: 'command',
  output: 'output',
  art: 'art',
  funOffer: 'funOffer',
} as const
export type TerminalLineKind = (typeof TerminalLineKind)[keyof typeof TerminalLineKind]

export type TerminalLine = {
  kind: TerminalLineKind
  text: string
  /** On an offer of Fun mode: the line that clicking it runs. */
  runs?: string
}

// inline = normal size; expanded = grown in place; matrix = expanded with the rain taking over.
export const TerminalMode = {
  inline: 'inline',
  expanded: 'expanded',
  matrix: 'matrix',
} as const
export type TerminalMode = (typeof TerminalMode)[keyof typeof TerminalMode]

// Long enough to read the command's output before the page changes underneath it.
const NAVIGATE_AFTER_OUTPUT_MS = 900

type UseTerminalOptions = {
  onExit: () => void
}

export function useTerminal({ onExit }: UseTerminalOptions) {
  const navigate = useNavigate()
  const { isFunMode, setIsFunMode } = useFunMode()
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number | null>(null)
  // The multi-line sprite currently sliding across the log, or null when nothing is playing.
  const [animation, setAnimation] = useState<string | null>(null)
  const [mode, setMode] = useState<TerminalMode>(TerminalMode.inline)
  const navigateTimeout = useRef<ReturnType<typeof setTimeout>>()
  const animationTimeout = useRef<ReturnType<typeof setTimeout>>()
  // The mode to return to when the rain is dismissed — matrix layers over inline or expanded.
  const preMatrixMode = useRef<TerminalMode>(TerminalMode.inline)
  const draft = useRef('')
  // The rest of a chain that has just switched modes.
  const afterModeSwitch = useRef<string[]>([])

  const cancelAnimation = useCallback(() => {
    clearTimeout(animationTimeout.current)
    setAnimation(null)
  }, [])

  const exitFullscreen = useCallback(() => setMode(TerminalMode.inline), [])
  const exitMatrix = useCallback(() => setMode(preMatrixMode.current), [])

  useEffect(
    () => () => {
      clearTimeout(navigateTimeout.current)
      clearTimeout(animationTimeout.current)
    },
    []
  )

  const ghost = useMemo(() => {
    const best = completions(input)[0]
    return best ? best.slice(input.length) : ''
  }, [input])

  // Shuffled once per mount, then round-robined — no repeats until the pool wraps. The cursor
  // survives mode toggles; the filter just decides which jokes the current mode may see.
  const jokeCycle = useRef<ShuffledCycle<Joke>>()
  if (!jokeCycle.current) jokeCycle.current = createShuffledCycle(jokes)
  const pickJoke = useCallback(
    () => jokeCycle.current?.next((joke) => isJokeAllowed(joke, isFunMode))?.joke ?? '',
    [isFunMode]
  )

  const print = useCallback(
    (...added: TerminalLine[]) => setLines((previous) => [...previous, ...added]),
    []
  )

  const site = useMemo<Site>(
    () => ({
      goTo: (path) => navigate(path),
      goBack: () => navigate(-1),
      toggleFun: () => setIsFunMode(!isFunMode),
    }),
    [navigate, isFunMode, setIsFunMode]
  )

  // Runs one command and returns whether a chain can carry on after it.
  const runCommand = useCallback(
    (command: string, rest: string[]): boolean => {
      const result = execute(command, {
        isFunMode,
        pathname: routePaths.home,
        cvHref,
        pickJoke,
        isCheatOn: (cheat) => isCheatOn(getCheatState(), cheat),
        listProcesses: () => listProcesses(isFunMode),
        isAlive,
      })
      print(
        ...(result.art
          ? [{ kind: TerminalLineKind.art, text: result.output.join('\n') }]
          : result.output.map((text) => ({ kind: TerminalLineKind.output, text }))),
        ...(result.offersFun
          ? [
              {
                kind: TerminalLineKind.funOffer,
                text: SWITCH_TO_FUN,
                runs: joinChain([FUN_MODE_COMMAND, command, ...rest]),
              },
            ]
          : [])
      )

      const { action } = result
      switch (action.type) {
        case TerminalActionType.animate:
          clearTimeout(animationTimeout.current)
          setAnimation(action.text ?? '')
          animationTimeout.current = setTimeout(cancelAnimation, TRAIN_DURATION_MS)
          break
        case TerminalActionType.toggleFullscreen:
          setMode((current) =>
            current === TerminalMode.inline ? TerminalMode.expanded : TerminalMode.inline
          )
          break
        case TerminalActionType.matrix:
          setMode((current) => {
            if (current !== TerminalMode.matrix) preMatrixMode.current = current
            return TerminalMode.matrix
          })
          break
        case TerminalActionType.clear:
          setLines([])
          break
        case TerminalActionType.exit:
          onExit()
          return false
        case TerminalActionType.navigate:
          clearTimeout(navigateTimeout.current)
          if (result.output.length > 0) {
            navigateTimeout.current = setTimeout(
              () => runSiteAction(action, site),
              NAVIGATE_AFTER_OUTPUT_MS
            )
          } else {
            runSiteAction(action, site)
          }
          break
        case TerminalActionType.toggleFun:
          // The rest waits for the page to change over, and is then read in the new mode.
          afterModeSwitch.current = rest
          runSiteAction(action, site)
          return false
        default:
          runSiteAction(action, site)
      }
      return !endsChain(result)
    },
    [isFunMode, onExit, pickJoke, print, site, cancelAnimation]
  )

  const runChain = useCallback(
    (commands: string[]) => {
      for (const [index, command] of commands.entries()) {
        if (!runCommand(command, commands.slice(index + 1))) return
      }
    },
    [runCommand]
  )

  useEffect(() => {
    const rest = afterModeSwitch.current
    afterModeSwitch.current = []
    runChain(rest)
  }, [isFunMode, runChain])

  const run = useCallback(
    (line?: string) => {
      const raw = (line ?? input).trim()
      if (!raw) return
      setInput('')
      setHistory((previous) => [...previous, raw])
      setHistoryIndex(null)
      cancelAnimation() // a new command stops any train still chugging

      unlock(VisitorAchievement.usedTerminal)
      print({ kind: TerminalLineKind.command, text: raw })
      const commands = splitChain(raw)
      if (commands.includes('')) print({ kind: TerminalLineKind.output, text: CHAIN_ERROR })
      else runChain(commands)
    },
    [input, print, runChain, cancelAnimation]
  )

  const acceptCompletion = useCallback(() => {
    const best = completions(input)[0]
    if (best) setInput(best)
  }, [input])

  const recallHistory = useCallback(
    (direction: -1 | 1) => {
      if (history.length === 0) return
      const current = historyIndex ?? history.length
      const next = current + direction
      if (next < 0) return
      // Stash the live line the first time we leave the bottom, so it comes back on return.
      if (historyIndex === null) draft.current = input
      if (next >= history.length) {
        setHistoryIndex(null)
        setInput(draft.current)
        return
      }
      setHistoryIndex(next)
      setInput(history[next])
    },
    [history, historyIndex, input]
  )

  return {
    lines,
    input,
    setInput,
    ghost,
    animation,
    mode,
    run,
    acceptCompletion,
    recallHistory,
    cancelAnimation,
    exitFullscreen,
    exitMatrix,
  }
}
