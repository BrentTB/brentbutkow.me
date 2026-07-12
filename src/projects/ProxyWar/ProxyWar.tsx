import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { GAME_NAME } from './data'
import { HOUSE_BOTS, getHouseBot } from './bots/house'
import { simulateMatch } from './engine/match'
import { makeReplayKey, normalizeSeed } from './engine/replay/replay-key'
import type { RecordedMatch } from './engine/replay/recording'
import { useArenaMatch } from './useArenaMatch'
import { createDrawCache, PALETTE, type DrawCache } from './renderer/draw-cache'
import { createFx, resetFx, spawnEffectsForTick, updateFx, type Fx } from './renderer/effects'
import { renderFrame } from './renderer/renderer'
import { computeView, type ArenaView } from './renderer/view'
import { BotPicker } from './components/BotPicker/BotPicker'
import { MatchControls } from './components/MatchControls/MatchControls'
import { OutcomePanel } from './components/OutcomePanel/OutcomePanel'
import { BatchPanel } from './components/BatchPanel/BatchPanel'
import { DebugOverlay } from './components/DebugOverlay/DebugOverlay'
import styles from './ProxyWar.module.scss'

const DEV_MODE = import.meta.env.VITE_PROXY_WAR_DEV_MODE === 'true'

/** Ticks the fx system replays event-by-event; a bigger jump is a scrub → hard reset. */
const MAX_FX_CATCHUP = 8

const randomSeed = () => normalizeSeed(Math.random() * 2 ** 32)

export function ProxyWar() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)

  const [botAId, setBotAId] = useState(HOUSE_BOTS[0].id)
  const [botBId, setBotBId] = useState(HOUSE_BOTS[1].id)
  const [seed, setSeed] = useState(randomSeed)
  const [vectors, setVectors] = useState(false)

  const match: RecordedMatch | null = useMemo(() => {
    const botA = getHouseBot(botAId)
    const botB = getHouseBot(botBId)
    if (!botA || !botB) return null
    return simulateMatch(makeReplayKey(seed, botA.id, botB.id), [botA, botB])
  }, [botAId, botBId, seed])

  const playback = useArenaMatch(match)
  const botNames: [string, string] = [
    getHouseBot(botAId)?.name ?? botAId,
    getHouseBot(botBId)?.name ?? botBId,
  ]

  // The render loop reads the latest playback through a ref — the RAF effect mounts once.
  const frameData = useRef({ match, index: 0, koVisible: false, vectors: false })
  frameData.current = {
    match,
    index: playback.index,
    koVisible: playback.koVisible,
    vectors,
  }

  useEffect(() => {
    const canvas = canvasRef.current
    const frame = frameRef.current
    if (!canvas || !frame) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const cache: DrawCache = createDrawCache()
    const fx: Fx = createFx()
    let view: ArenaView | null = null

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const cssWidth = frame.clientWidth
      const cssHeight = frame.clientHeight
      canvas.width = Math.round(cssWidth * dpr)
      canvas.height = Math.round(cssHeight * dpr)
      view = computeView(cssWidth, cssHeight, dpr)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(frame)

    let raf = 0
    let lastNow: number | null = null
    let lastMatch: RecordedMatch | null = null
    let lastIndex = -1

    const step = (now: number) => {
      raf = requestAnimationFrame(step)
      const dt = lastNow === null ? 0 : Math.min((now - lastNow) / 1000, 0.1)
      lastNow = now
      const { match: current, index, koVisible, vectors: debug } = frameData.current
      if (!current || !view) {
        lastMatch = current
        return
      }
      if (current !== lastMatch) {
        resetFx(fx)
        lastMatch = current
        lastIndex = -1
      }
      if (index !== lastIndex) {
        if (index > lastIndex && index - lastIndex <= MAX_FX_CATCHUP) {
          for (let i = lastIndex + 1; i <= index; i++) spawnEffectsForTick(fx, current.states[i])
        } else {
          resetFx(fx)
        }
        lastIndex = index
      }
      updateFx(fx, dt)
      renderFrame(ctx, current.states[index], view, cache, fx, {
        debug,
        koProgress: koVisible ? 1 : null,
      })
    }
    raf = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [])

  const lastIndex = match ? match.states.length - 1 : 0

  return (
    <div
      className={styles.wrapper}
      style={{ '--bot-a': PALETTE.bots[0], '--bot-b': PALETTE.bots[1] } as React.CSSProperties}
    >
      <div className={styles.pageIntro}>
        <PageHeader title={GAME_NAME} />
        <p className={styles.intro}>
          You don&apos;t fight. Your code fights for you. Every match is a pure function of its
          seed, so you can scrub straight back to the moment it went wrong and watch it again, tick
          for tick. House bots only for now: this is the prototype bench.
        </p>
      </div>

      <div className={styles.bench}>
        <div ref={frameRef} className={styles.arenaFrame}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            role="img"
            aria-label={`Arena replay: ${botNames[0]} versus ${botNames[1]}`}
          />
        </div>
        <MatchControls playback={playback} lastIndex={lastIndex} />

        <div className={styles.panels}>
          <section className={styles.panel} aria-label="Matchup">
            <div className={styles.matchupRow}>
              <BotPicker label="Gold corner" value={botAId} onChange={setBotAId} />
              <span className={styles.vs}>vs</span>
              <BotPicker label="Blue corner" value={botBId} onChange={setBotBId} />
            </div>
            <div className={styles.seedRow}>
              <label className={styles.seedLabel} htmlFor="proxy-war-seed">
                Seed
              </label>
              <input
                id="proxy-war-seed"
                className={styles.seedInput}
                type="text"
                inputMode="numeric"
                value={seed}
                onChange={(e) => {
                  const parsed = Number(e.target.value)
                  setSeed(normalizeSeed(Number.isNaN(parsed) ? 0 : parsed))
                }}
              />
              <button
                type="button"
                className={styles.seedButton}
                onClick={() => setSeed(randomSeed())}
              >
                Reroll
              </button>
            </div>
          </section>

          <section className={styles.panel} aria-label="Match result">
            {match && <OutcomePanel match={match} botNames={botNames} />}
          </section>

          <section className={styles.panel} aria-label="Batch runner">
            <BatchPanel botAId={botAId} botBId={botBId} botNames={botNames} onLoadSeed={setSeed} />
          </section>
        </div>

        {DEV_MODE && match && (
          <DebugOverlay
            state={match.states[playback.index]}
            intents={playback.index > 0 ? match.intents[playback.index - 1] : null}
            botNames={botNames}
            vectors={vectors}
            onToggleVectors={() => setVectors((v) => !v)}
          />
        )}
      </div>
    </div>
  )
}
