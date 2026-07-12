// RAF playback over a RecordedMatch: watching is walking the retained states array, so
// play/pause/speed/scrub/replay are all just index arithmetic. Owns the hitstop freeze and the
// K.O. flag; drawing belongs to the page's render loop.

import { useEffect, useMemo, useRef, useState } from 'react'
import { ARENA_RULES } from './data'
import type { RecordedMatch } from './engine/replay/recording'
import { ArenaEventType } from './engine/types'

export const PLAYBACK_SPEEDS = [0.5, 1, 2, 4] as const
type PlaybackSpeed = (typeof PLAYBACK_SPEEDS)[number]

const HITSTOP_SECONDS = 0.1
/** Clamp huge frame gaps (tab switch) so playback doesn't leap. */
const MAX_FRAME_SECONDS = 0.25

export type ArenaMatchPlayback = {
  index: number
  playing: boolean
  speed: PlaybackSpeed
  atEnd: boolean
  /** True once playback has shown the killing blow — drives the K.O. banner. */
  koVisible: boolean
  togglePlay: () => void
  setSpeed: (speed: PlaybackSpeed) => void
  scrubTo: (index: number) => void
  replay: () => void
}

export function useArenaMatch(match: RecordedMatch | null): ArenaMatchPlayback {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<PlaybackSpeed>(1)
  const indexRef = useRef(0)
  const tickAccumulator = useRef(0)
  const freezeSeconds = useRef(0)
  const lastFrameTime = useRef<number | null>(null)

  const lastIndex = match ? match.states.length - 1 : 0

  // The tick whose playback triggers hitstop + K.O. (the last death of the match, if any).
  const deathTick = useMemo(() => {
    if (!match) return null
    for (let i = match.states.length - 1; i >= 0; i--) {
      if (match.states[i].events.some((e) => e.type === ArenaEventType.death)) return i
    }
    return null
  }, [match])

  const jumpTo = (next: number) => {
    indexRef.current = next
    setIndex(next)
    tickAccumulator.current = 0
    freezeSeconds.current = 0
  }

  // New match → restart playback from tick 0.
  useEffect(() => {
    indexRef.current = 0
    setIndex(0)
    setPlaying(match !== null)
    tickAccumulator.current = 0
    freezeSeconds.current = 0
    lastFrameTime.current = null
  }, [match])

  useEffect(() => {
    if (!playing || !match) return
    let raf = 0
    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const last = lastFrameTime.current ?? now
      lastFrameTime.current = now
      const dt = Math.min((now - last) / 1000, MAX_FRAME_SECONDS)

      if (freezeSeconds.current > 0) {
        freezeSeconds.current -= dt
        return
      }

      tickAccumulator.current += dt * speed * ARENA_RULES.tickRate
      const advance = Math.floor(tickAccumulator.current)
      if (advance === 0) return
      tickAccumulator.current -= advance

      let next = Math.min(indexRef.current + advance, lastIndex)
      if (deathTick !== null && indexRef.current < deathTick && next >= deathTick) {
        next = deathTick
        freezeSeconds.current = HITSTOP_SECONDS
      }
      indexRef.current = next
      setIndex(next)
      if (next >= lastIndex) setPlaying(false)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      lastFrameTime.current = null
    }
  }, [playing, speed, match, lastIndex, deathTick])

  const atEnd = match !== null && index >= lastIndex

  return {
    index,
    playing,
    speed,
    atEnd,
    koVisible: deathTick !== null && index >= deathTick,
    togglePlay: () => {
      if (!match) return
      if (atEnd && !playing) {
        jumpTo(0)
        setPlaying(true)
        return
      }
      setPlaying((p) => !p)
    },
    setSpeed,
    scrubTo: (target: number) => {
      if (!match) return
      jumpTo(Math.max(0, Math.min(Math.round(target), lastIndex)))
    },
    replay: () => {
      if (!match) return
      jumpTo(0)
      setPlaying(true)
    },
  }
}
