import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useFunMode } from '../../../../contexts/useFunMode'
import { isJokeAllowed, jokes } from '../../../../data/jokes'
import { queueEyebrowText } from '../../eyebrow-queue'
import { Joke } from '../../../../data/jokes.types'
import { createShuffledCycle, ShuffledCycle } from '../../../../utils/shuffled-cycle'
import { CV_DOWNLOAD_NAME, cvHref } from '../../../../data/cv'
import { isCheatOn } from '../../../../cheats/cheat-state'
import { SWITCH_TO_FUN } from '../../../../components/CheatHud/SwitchToFun'
import { activateCheat, getCheatState } from '../../../../cheats/cheat-store'
import { TRAIN_DURATION_MS } from './ascii'
import {
  CHAIN_ERROR,
  completions,
  execute,
  FUN_MODE_COMMAND,
  joinChain,
  splitChain,
  TerminalActionType,
} from './terminal-engine'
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

  // Runs one command and returns whether a chain can carry on after it.
  const runCommand = useCallback(
    (command: string, rest: string[]): boolean => {
      const result = execute(command, {
        isFunMode,
        cvHref,
        pickJoke,
        isCheatOn: (cheat) => isCheatOn(getCheatState(), cheat),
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

      switch (result.action.type) {
        case TerminalActionType.navigate: {
          const path = result.action.path
          if (!path) break
          if (result.output.length > 0) {
            clearTimeout(navigateTimeout.current)
            navigateTimeout.current = setTimeout(() => navigate(path), NAVIGATE_AFTER_OUTPUT_MS)
          } else {
            navigate(path)
          }
          return false
        }
        case TerminalActionType.back:
          navigate(-1)
          return false
        case TerminalActionType.openExternal:
          if (result.action.path) {
            // An anchor click, not window.open: a real user-initiated navigation that popup blockers
            // allow (window.open with a features string reads as a popup and gets blocked on deployed
            // origins, even though localhost lets it through). Mirrors SafeLink and the CV download.
            const link = document.createElement('a')
            link.href = result.action.path
            link.target = '_blank'
            link.rel = 'noopener noreferrer'
            link.click()
          }
          break
        case TerminalActionType.setEyebrow:
          if (result.action.text) queueEyebrowText(result.action.text)
          break
        case TerminalActionType.animate:
          clearTimeout(animationTimeout.current)
          setAnimation(result.action.text ?? '')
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
        case TerminalActionType.toggleFun:
          // The rest waits for the page to change over, and is then read in the new mode.
          afterModeSwitch.current = rest
          setIsFunMode(!isFunMode)
          return false
        case TerminalActionType.downloadCv: {
          if (cvHref) {
            const anchor = document.createElement('a')
            anchor.href = cvHref
            anchor.download = CV_DOWNLOAD_NAME
            anchor.click()
            unlock(VisitorAchievement.downloadedCv)
          }
          break
        }
        case TerminalActionType.cheat:
          if (result.action.cheat) activateCheat(result.action.cheat)
          break
        case TerminalActionType.clear:
          setLines([])
          break
        case TerminalActionType.exit:
          onExit()
          return false
        case TerminalActionType.none:
          break
      }
      return !result.failed
    },
    [isFunMode, navigate, onExit, pickJoke, print, setIsFunMode, cancelAnimation]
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
