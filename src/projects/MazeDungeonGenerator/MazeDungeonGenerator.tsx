import { createRef, useCallback, useMemo, useRef, useState } from 'react'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { useFunMode } from '../../contexts/useFunMode'
import { useFullscreen } from '../../components/fullscreen/useFullscreen'
import { useMediaQuery } from '../../components/utils/useMediaQuery'
import { downloadBlob } from '../../components/utils/download'
import { cssVars } from '../../utils/css-vars'
import { MazeView, RunPhase } from './maze-dungeon.types'
import {
  ALGORITHMS,
  ALGORITHM_ORDER,
  DEFAULTS,
  EXPORT_CELL_PIXELS,
  MAZE_SIZES,
  STEPS_PER_SECOND,
  copy,
} from './data'
import { MazeRun, createMazeRun } from './engine/maze/maze-run'
import { MazeParams, newSeed } from './engine/share'
import { MazePalette, drawMaze, readPalette } from './render/maze-renderer'
import { useGeneratorRun } from './hooks/useGeneratorRun'
import { useShareParams } from './hooks/useShareParams'
import { MazeCanvas } from './components/MazeCanvas/MazeCanvas'
import { MazeStats } from './components/MazeStats/MazeStats'
import { MazeSettings } from './components/MazeSettings/MazeSettings'
import { MazeActions } from './components/MazeActions/MazeActions'
import styles from './MazeDungeonGenerator.module.scss'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/** One run per maze on screen: the chosen algorithm, or every algorithm on the same seed for a race. */
function createRuns(params: MazeParams): MazeRun[] {
  const { width, height } = MAZE_SIZES[params.size]
  const algorithms = params.view === MazeView.race ? ALGORITHM_ORDER : [params.algorithm]
  return algorithms.map((algorithm) =>
    createMazeRun({
      width,
      height,
      algorithm,
      seed: params.seed,
      start: 0,
      goal: width * height - 1,
    })
  )
}

/**
 * Where a finished maze placed in a race. Every maze takes its steps at the same pace, so the order they
 * finish in is just the order of how many steps each one needed.
 */
function placeOf(run: MazeRun, runs: readonly MazeRun[]): number | undefined {
  if (runs.length < 2 || run.phase !== RunPhase.done) return undefined
  return runs.filter((other) => other.phase === RunPhase.done && other.steps < run.steps).length
}

export function MazeDungeonGenerator() {
  const { isFunMode } = useFunMode()
  const bodyRef = useRef<HTMLDivElement>(null)
  const fullscreen = useFullscreen(bodyRef)
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY)

  // Null until the hash has been read: the seed is rolled in an effect, so the server render and the first
  // client render agree.
  const [params, setParams] = useState<MazeParams | null>(null)
  const link = useShareParams(
    useCallback(
      (arrived: MazeParams | null) => setParams(arrived ?? { ...DEFAULTS, seed: newSeed() }),
      []
    )
  )

  const runs = useMemo(() => (params ? createRuns(params) : []), [params])
  const canvasRefs = useMemo(() => ALGORITHM_ORDER.map(() => createRef<HTMLCanvasElement>()), [])
  const paletteRef = useRef<MazePalette | null>(null)

  const draw = () => {
    runs.forEach((run, index) => {
      const canvas = canvasRefs[index].current
      const context = canvas?.getContext('2d')
      if (!canvas || !context || canvas.width === 0) return
      paletteRef.current ??= readPalette(canvas)
      drawMaze(context, run, paletteRef.current)
    })
  }

  const generator = useGeneratorRun({
    runners: runs,
    stepsPerSecond: STEPS_PER_SECOND[params?.size ?? DEFAULTS.size],
    draw,
    // With reduced motion nothing moves until asked: a maze waits for Play, or for Skip to the end.
    startPaused: reducedMotion,
  })

  const { redraw } = generator

  const moveMarkers = useCallback(
    (start: number, goal: number) => {
      runs.forEach((run) => run.moveMarkers(start, goal))
      redraw()
    },
    [runs, redraw]
  )

  const update = (change: Partial<MazeParams>) =>
    setParams((current) => (current ? { ...current, ...change } : current))

  const exportPng = () => {
    const run = runs[0]
    if (!run || !params) return
    const canvas = document.createElement('canvas')
    canvas.width = run.grid.width * EXPORT_CELL_PIXELS
    canvas.height = run.grid.height * EXPORT_CELL_PIXELS
    const context = canvas.getContext('2d')
    if (!context) return
    drawMaze(context, run, paletteRef.current ?? readPalette(document.documentElement))
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `maze-${run.algorithm}-${params.seed.toString(36)}.png`)
    }, 'image/png')
  }

  const view = params?.view ?? DEFAULTS.view
  const algorithm = params?.algorithm ?? DEFAULTS.algorithm
  const size = params?.size ?? DEFAULTS.size
  const isRace = view === MazeView.race
  const { width, height } = MAZE_SIZES[size]

  return (
    <PageLayout>
      <PageHeader title={copy.title}>{isFunMode ? copy.taglineFun : copy.tagline}</PageHeader>

      <div
        ref={bodyRef}
        className={[
          styles.body,
          fullscreen.isFullscreen ? styles.filling : '',
          fullscreen.isPseudo ? styles.pseudo : '',
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <MazeSettings
          view={view}
          algorithm={algorithm}
          size={size}
          onView={(next) => update({ view: next })}
          onAlgorithm={(next) => update({ algorithm: next })}
          onSize={(next) => update({ size: next })}
        />

        <div className={styles.stage} data-view={view}>
          {runs.length === 0 ? (
            // Holds the maze's space until the seed is rolled, so nothing jumps when it appears.
            <div
              className={styles.placeholder}
              style={cssVars({ '--grid-ratio': `${width} / ${height}` })}
            />
          ) : (
            runs.map((run, index) => (
              <figure key={index} className={styles.lane}>
                {isRace && (
                  <figcaption className={styles.laneTitle}>
                    {ALGORITHMS[run.algorithm].short}
                  </figcaption>
                )}
                <MazeCanvas
                  run={run}
                  canvasRef={canvasRefs[index]}
                  label={
                    isRace
                      ? `${ALGORITHMS[run.algorithm].name}. ${copy.canvasLabel}`
                      : copy.canvasLabel
                  }
                  onResize={redraw}
                  onMoveMarkers={moveMarkers}
                />
                {isRace && <MazeStats run={run} place={placeOf(run, runs)} />}
              </figure>
            ))
          )}
        </div>

        {!isRace && runs[0] && <MazeStats run={runs[0]} />}

        <MazeActions
          run={generator}
          onRegenerate={() => update({ seed: newSeed() })}
          shareOutcome={link.outcome}
          onShare={() => params && link.share(params)}
          onExport={isRace ? undefined : exportPng}
          isFullscreen={fullscreen.isFullscreen}
          onToggleFullscreen={fullscreen.toggle}
        />

        <div className={styles.notes} aria-live="polite">
          {!isRace && <p className={styles.blurb}>{ALGORITHMS[algorithm].blurb}</p>}
          <p className={styles.hint}>{link.note ?? copy.hint}</p>
        </div>
      </div>
    </PageLayout>
  )
}
