import { MazeAlgorithm, MazeSize, MazeView, isMazeAlgorithm } from '../../maze-dungeon.types'
import { ALGORITHMS, ALGORITHM_ORDER, MAZE_SIZES, copy } from '../../data'
import { SegmentedToggle } from '../../../../components/inputs/SegmentedToggle'
import { Select } from '../../../../components/inputs/Select'
import type { SelectOption } from '../../../../components/inputs/option.types'
import styles from './MazeSettings.module.scss'

const viewOptions = Object.values(MazeView).map((value) => ({ value, label: copy.views[value] }))
const sizeOptions = Object.values(MazeSize).map((value) => ({
  value,
  label: MAZE_SIZES[value].label,
}))
const algorithmOptions: SelectOption[] = ALGORITHM_ORDER.map((value) => ({
  value,
  label: ALGORITHMS[value].name,
}))

type MazeSettingsProps = {
  view: MazeView
  algorithm: MazeAlgorithm
  size: MazeSize
  onView(view: MazeView): void
  onAlgorithm(algorithm: MazeAlgorithm): void
  onSize(size: MazeSize): void
}

/** What maze to build: one algorithm or all four racing, and how big. */
export function MazeSettings({
  view,
  algorithm,
  size,
  onView,
  onAlgorithm,
  onSize,
}: MazeSettingsProps) {
  return (
    <div className={styles.settings}>
      <SegmentedToggle
        options={viewOptions}
        value={view}
        onChange={onView}
        ariaLabel={copy.viewLabel}
      />

      {/* A race runs every algorithm, so there is nothing to pick. */}
      {view === MazeView.single && (
        <Select
          value={algorithm}
          options={algorithmOptions}
          ariaLabel={copy.algorithmLabel}
          triggerClassName={styles.trigger}
          onChange={(value) => {
            if (isMazeAlgorithm(value)) onAlgorithm(value)
          }}
        />
      )}

      <div className={styles.size}>
        <SegmentedToggle
          options={sizeOptions}
          value={size}
          onChange={onSize}
          ariaLabel={copy.sizeLabel}
        />
      </div>
    </div>
  )
}
