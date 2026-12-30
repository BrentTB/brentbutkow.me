import { useSyncExternalStore } from 'react'

/** The parts of the site that `top` lists and `kill` takes away. */
export const ProcessName = {
  brent: 'brent',
  navbar: 'navbar',
  footer: 'footer',
  favicon: 'favicon',
  terminal: 'terminal',
  eyebrow: 'eyebrow',
  filmGrain: 'film-grain',
  glow: 'glow',
  glyphField: 'glyph-field',
  dadJokes: 'dad-jokes',
} as const
export type ProcessName = (typeof ProcessName)[keyof typeof ProcessName]

export type Process = { pid: number; name: ProcessName; cpu: number }

type ProcessInfo = { pid: number; cpu: number; funOnly?: boolean }

const processes: Record<ProcessName, ProcessInfo> = {
  [ProcessName.brent]: { pid: 1, cpu: 3 },
  [ProcessName.navbar]: { pid: 80, cpu: 2 },
  [ProcessName.footer]: { pid: 81, cpu: 0.4 },
  [ProcessName.favicon]: { pid: 132, cpu: 6 },
  [ProcessName.terminal]: { pid: 149, cpu: 8 },
  [ProcessName.eyebrow]: { pid: 200, cpu: 1.5 },
  [ProcessName.filmGrain]: { pid: 404, cpu: 0.8 },
  [ProcessName.glow]: { pid: 418, cpu: 0.6 },
  [ProcessName.dadJokes]: { pid: 1993, cpu: 42 },
  [ProcessName.glyphField]: { pid: 2048, cpu: 17, funOnly: true },
}

/** The one process the rest depend on. */
export const INIT = ProcessName.brent

export const processNames = Object.keys(processes) as ProcessName[]

export const pidOf = (name: ProcessName): number => processes[name].pid

/** Finds a process by its number or its name. */
export const findProcess = (target: string): ProcessName | undefined =>
  processNames.find((name) => name === target || String(processes[name].pid) === target)

// Lives in memory, so a reload starts everything again.
const killed = new Set<ProcessName>()
const listeners = new Set<() => void>()

/** Lists what was killed on <html>, for the parts that are only CSS. */
const KILLED_ATTRIBUTE = 'data-killed'

function publish() {
  if (killed.size > 0) {
    document.documentElement.setAttribute(KILLED_ATTRIBUTE, [...killed].join(' '))
  } else {
    document.documentElement.removeAttribute(KILLED_ATTRIBUTE)
  }
  listeners.forEach((listener) => listener())
}

export function killProcess(name: ProcessName) {
  killed.add(name)
  publish()
}

/** Brings everything back, as a reload does. */
export function restartProcesses() {
  killed.clear()
  publish()
}

export const isAlive = (name: ProcessName): boolean => !killed.has(name)

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useIsAlive = (name: ProcessName): boolean =>
  useSyncExternalStore(
    subscribe,
    () => isAlive(name),
    () => true
  )

/** What is running now, busiest first. The load wanders a little between looks. */
export const listProcesses = (isFunMode: boolean, random = Math.random): Process[] =>
  processNames
    .filter((name) => isAlive(name) && (isFunMode || !processes[name].funOnly))
    .map((name) => ({
      name,
      pid: processes[name].pid,
      cpu: processes[name].cpu * (0.8 + random() * 0.4),
    }))
    .sort((a, b) => b.cpu - a.cpu)
