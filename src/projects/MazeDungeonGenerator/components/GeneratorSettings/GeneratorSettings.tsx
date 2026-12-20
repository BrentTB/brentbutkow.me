import {
  GridSize,
  MazeView,
  Mode,
  isDungeonAlgorithm,
  isMazeAlgorithm,
} from '../../maze-dungeon.types'
import {
  DUNGEON_ALGORITHMS,
  DUNGEON_ALGORITHM_ORDER,
  MAZE_ALGORITHMS,
  MAZE_ALGORITHM_ORDER,
  SIZE_LABELS,
  copy,
} from '../../data'
import { GeneratorParams } from '../../engine/share'
import { SegmentedToggle } from '../../../../components/inputs/SegmentedToggle'
import { Select } from '../../../../components/inputs/Select'
import type { SelectOption } from '../../../../components/inputs/option.types'
import styles from './GeneratorSettings.module.scss'

const modeOptions = Object.values(Mode).map((value) => ({ value, label: copy.modes[value] }))
const viewOptions = Object.values(MazeView).map((value) => ({ value, label: copy.views[value] }))
const sizeOptions = Object.values(GridSize).map((value) => ({ value, label: SIZE_LABELS[value] }))
const mazeOptions: SelectOption[] = MAZE_ALGORITHM_ORDER.map((value) => ({
  value,
  label: MAZE_ALGORITHMS[value].name,
}))
const dungeonOptions: SelectOption[] = DUNGEON_ALGORITHM_ORDER.map((value) => ({
  value,
  label: DUNGEON_ALGORITHMS[value].name,
}))

type GeneratorSettingsProps = {
  params: GeneratorParams
  onChange(change: Partial<GeneratorParams>): void
}

/** What to build: a maze or a dungeon, which algorithm (or a race of all of them), and how big. */
export function GeneratorSettings({ params, onChange }: GeneratorSettingsProps) {
  const isMaze = params.mode === Mode.maze

  return (
    <div className={styles.settings}>
      <SegmentedToggle
        options={modeOptions}
        value={params.mode}
        onChange={(mode) => onChange({ mode })}
        ariaLabel={copy.modeLabel}
      />

      {isMaze && (
        <SegmentedToggle
          options={viewOptions}
          value={params.view}
          onChange={(view) => onChange({ view })}
          ariaLabel={copy.viewLabel}
        />
      )}

      {/* A race runs every maze algorithm, so there is nothing to pick. */}
      {isMaze && params.view === MazeView.single && (
        <Select
          value={params.algorithm}
          options={mazeOptions}
          ariaLabel={copy.algorithmLabel}
          triggerClassName={styles.trigger}
          onChange={(value) => {
            if (isMazeAlgorithm(value)) onChange({ algorithm: value })
          }}
        />
      )}

      {!isMaze && (
        <Select
          value={params.dungeonAlgorithm}
          options={dungeonOptions}
          ariaLabel={copy.algorithmLabel}
          triggerClassName={styles.trigger}
          onChange={(value) => {
            if (isDungeonAlgorithm(value)) onChange({ dungeonAlgorithm: value })
          }}
        />
      )}

      <div className={styles.size}>
        <SegmentedToggle
          options={sizeOptions}
          value={params.size}
          onChange={(size) => onChange({ size })}
          ariaLabel={copy.sizeLabel}
        />
      </div>
    </div>
  )
}
