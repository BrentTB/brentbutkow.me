import { createRef, useCallback, useMemo, useRef, useState } from 'react'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { useFunMode } from '../../contexts/useFunMode'
import { useFullscreen } from '../../components/fullscreen/useFullscreen'
import { useMediaQuery } from '../../components/utils/useMediaQuery'
import { downloadBlob } from '../../components/utils/download'
import { cssVars } from '../../utils/css-vars'
import { MazeView, Mode, RunPhase } from './maze-dungeon.types'
import {
  DEFAULTS,
  DUNGEON_ALGORITHMS,
  EXPORT_CELL_PIXELS,
  GRID_SIZES,
  MAZE_ALGORITHMS,
  MAZE_ALGORITHM_ORDER,
  STEPS_PER_SECOND,
  copy,
} from './data'
import { MazeRun, createMazeRun } from './engine/maze/maze-run'
import { DungeonRun, createDungeonRun } from './engine/dungeon/dungeon-run'
import { GeneratorParams, newSeed } from './engine/share'
import { GridPalette, readPalette } from './render/overlay'
import { drawMaze } from './render/maze-renderer'
import { drawDungeon } from './render/dungeon-renderer'
import { useGeneratorRun } from './hooks/useGeneratorRun'
import { useShareParams } from './hooks/useShareParams'
import { GridCanvas } from './components/GridCanvas/GridCanvas'
import { RunStats } from './components/RunStats/RunStats'
import { GeneratorSettings } from './components/GeneratorSettings/GeneratorSettings'
import { GeneratorActions } from './components/GeneratorActions/GeneratorActions'
import styles from './MazeDungeonGenerator.module.scss'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

type AnyRun = MazeRun | DungeonRun

/**
 * One run per grid on screen: a dungeon, a maze, or every maze algorithm on the same seed for a race.
 * The maze markers start in opposite corners; a dungeon places its own once it has been dug.
 */
function createRuns(params: GeneratorParams): AnyRun[] {
  const { width, height } = GRID_SIZES[params.mode][params.size]
  if (params.mode === Mode.dungeon) {
    return [
      createDungeonRun({ width, height, algorithm: params.dungeonAlgorithm, seed: params.seed }),
    ]
  }
  const algorithms = params.view === MazeView.race ? MAZE_ALGORITHM_ORDER : [params.algorithm]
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

function drawRun(context: CanvasRenderingContext2D, run: AnyRun, palette: GridPalette) {
  if (run.mode === Mode.maze) drawMaze(context, run, palette)
  else drawDungeon(context, run, palette)
}

function copyFor(run: AnyRun) {
  return run.mode === Mode.maze ? MAZE_ALGORITHMS[run.algorithm] : DUNGEON_ALGORITHMS[run.algorithm]
}

/**
 * Where a finished maze placed in a race. Every maze takes its steps at the same pace, so the order they
 * finish in is just the order of how many steps each one needed.
 */
function placeOf(run: AnyRun, runs: readonly AnyRun[]): number | undefined {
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
  const [params, setParams] = useState<GeneratorParams | null>(null)
  const link = useShareParams(
    useCallback(
      (arrived: GeneratorParams | null) => setParams(arrived ?? { ...DEFAULTS, seed: newSeed() }),
      []
    )
  )

  const runs = useMemo(() => (params ? createRuns(params) : []), [params])
  // One canvas per possible lane; a race is the most there can be.
  const canvasRefs = useMemo(
    () => MAZE_ALGORITHM_ORDER.map(() => createRef<HTMLCanvasElement>()),
    []
  )
  const paletteRef = useRef<GridPalette | null>(null)

  const draw = () => {
    runs.forEach((run, index) => {
      const canvas = canvasRefs[index].current
      const context = canvas?.getContext('2d')
      if (!canvas || !context || canvas.width === 0) return
      paletteRef.current ??= readPalette(canvas)
      drawRun(context, run, paletteRef.current)
    })
  }

  const mode = params?.mode ?? DEFAULTS.mode
  const size = params?.size ?? DEFAULTS.size
  const generator = useGeneratorRun({
    runners: runs,
    stepsPerSecond: STEPS_PER_SECOND[mode][size],
    draw,
    // With reduced motion nothing moves until asked: a grid waits for Play, or for Skip to the end.
    startPaused: reducedMotion,
  })

  const { redraw } = generator

  const moveMarkers = useCallback(
    (start: number, goal: number) => {
      // Lanes in a race share their markers, and a maze accepts any cell, so every lane takes the move.
      let moved = false
      for (const run of runs) moved = run.moveMarkers(start, goal) || moved
      if (moved) redraw()
    },
    [runs, redraw]
  )

  const update = (change: Partial<GeneratorParams>) =>
    setParams((current) => (current ? { ...current, ...change } : current))

  const exportPng = () => {
    const run = runs[0]
    if (!run || !params) return
    const canvas = document.createElement('canvas')
    canvas.width = run.grid.width * EXPORT_CELL_PIXELS[run.mode]
    canvas.height = run.grid.height * EXPORT_CELL_PIXELS[run.mode]
    const context = canvas.getContext('2d')
    if (!context) return
    drawRun(context, run, paletteRef.current ?? readPalette(document.documentElement))
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${run.mode}-${run.algorithm}-${params.seed.toString(36)}.png`)
    }, 'image/png')
  }

  const isRace = mode === Mode.maze && (params?.view ?? DEFAULTS.view) === MazeView.race
  const { width, height } = GRID_SIZES[mode][size]
  const single = isRace ? undefined : runs[0]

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
        <GeneratorSettings params={params ?? { ...DEFAULTS, seed: 0 }} onChange={update} />

        <div className={styles.stage} data-view={isRace ? MazeView.race : MazeView.single}>
          {runs.length === 0 ? (
            // Holds the grid's space until the seed is rolled, so nothing jumps when it appears.
            <div
              className={styles.placeholder}
              style={cssVars({ '--grid-ratio': `${width} / ${height}` })}
            />
          ) : (
            runs.map((run, index) => (
              <figure key={index} className={styles.lane}>
                {isRace && (
                  <figcaption className={styles.laneTitle}>{copyFor(run).short}</figcaption>
                )}
                <GridCanvas
                  run={run}
                  canvasRef={canvasRefs[index]}
                  label={
                    isRace
                      ? `${copyFor(run).name}. ${copy.canvasLabel[run.mode]}`
                      : copy.canvasLabel[run.mode]
                  }
                  onResize={redraw}
                  onMoveMarkers={moveMarkers}
                />
                {isRace && <RunStats run={run} place={placeOf(run, runs)} />}
              </figure>
            ))
          )}
        </div>

        {single && <RunStats run={single} />}

        <GeneratorActions
          run={generator}
          regenerateLabel={copy.regenerate[mode]}
          onRegenerate={() => update({ seed: newSeed() })}
          shareOutcome={link.outcome}
          onShare={() => params && link.share(params)}
          onExport={isRace ? undefined : exportPng}
          isFullscreen={fullscreen.isFullscreen}
          onToggleFullscreen={fullscreen.toggle}
        />

        <div className={styles.notes} aria-live="polite">
          {single && <p className={styles.blurb}>{copyFor(single).blurb}</p>}
          <p className={styles.hint}>{link.note ?? copy.hint[mode]}</p>
        </div>
      </div>
    </PageLayout>
  )
}
