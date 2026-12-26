import { MaterialId } from '../../pixel-world.types'
import { simCopy } from '../../data'
import { MATERIALS } from '../../engine/materials'
import { materialTexture } from '../../engine/palette'
import styles from './MaterialSlots.module.scss'

type MaterialSlotsProps = {
  /** What each slot holds, or null for one still empty. */
  slots: readonly (MaterialId | null)[]
  /** The slot waiting to be filled by the next material picked, or null when none is. */
  waiting: number | null
  /** Whether pressing a slot changes what it holds rather than drawing with it. */
  editing: boolean
  /** The material the brush is on, so a slot holding it can show as the one in use. */
  selected: MaterialId
  /** Draw with what a slot holds. */
  onUse(index: number): void
  /** Put this slot in line for the next material picked, replacing whatever it holds. */
  onAssign(index: number): void
  /** Start editing, or give up on it. */
  onToggleEdit(): void
}

/**
 * The materials you keep coming back to, kept to hand so a handful worked with together does not mean a trip
 * through the group tabs every time. Press an empty slot and then a material to fill it; press a full one to
 * draw with it. Edit, then a slot, then a material swaps what is in it; a double press or Shift is the shortcut.
 */
export function MaterialSlots({
  slots,
  waiting,
  editing,
  selected,
  onUse,
  onAssign,
  onToggleEdit,
}: MaterialSlotsProps) {
  const pickingSlot = editing && waiting === null

  // `data-reserve` holds the text each label swaps with, so the row keeps its width whichever is showing.
  return (
    <div className={styles.slots} role="group" aria-label="Favourite materials">
      <span
        className={`${styles.title} ${styles.reserve}`}
        data-reserve={pickingSlot ? simCopy.slots.title : simCopy.slots.editing}
        aria-live="polite"
      >
        {pickingSlot ? simCopy.slots.editing : simCopy.slots.title}
      </span>
      <button
        type="button"
        className={styles.edit}
        aria-label={editing ? 'Cancel editing favourites' : 'Edit favourites'}
        onClick={onToggleEdit}
      >
        <span
          className={styles.reserve}
          data-reserve={editing ? simCopy.slots.edit : simCopy.slots.cancel}
        >
          {editing ? simCopy.slots.cancel : simCopy.slots.edit}
        </span>
      </button>

      {slots.map((material, index) => {
        const isWaiting = waiting === index
        const label = material === null ? simCopy.slots.empty : MATERIALS[material].label
        // Match the visible text: a waiting slot reads "Pick one", so a screen reader has to hear that it is
        // waiting rather than still "empty".
        const name = isWaiting
          ? `Favourite ${index + 1}, waiting for a material`
          : material === null
            ? `Favourite ${index + 1}, empty`
            : `Favourite ${index + 1}, ${MATERIALS[material].label}${editing ? ', press to change' : ''}`
        const hint =
          material === null
            ? simCopy.slots.setHint
            : editing
              ? simCopy.slots.changeHint
              : simCopy.slots.useHint

        return (
          <button
            key={index}
            type="button"
            className={`${styles.slot} ${isWaiting ? styles.waiting : editing ? styles.editable : ''}`}
            aria-label={name}
            // Filling or changing a slot is an action, not a toggle; only a slot that draws is the brush toggle.
            aria-pressed={material === null || editing ? undefined : material === selected}
            title={hint}
            onClick={(event) => {
              // The first press of a double one has already put the slot in line; the second must not undo it.
              if (editing && event.detail > 1) return
              // An empty slot is asking to be filled. A full one draws, unless the press is a second one or
              // came with Shift — either way a deliberate "change this", and Shift keeps it reachable from
              // the keyboard, where a double click is not.
              if (editing || material === null || event.detail > 1 || event.shiftKey)
                onAssign(index)
              else onUse(index)
            }}
          >
            {material !== null && (
              <span
                className={styles.chip}
                style={{ backgroundImage: materialTexture(material) }}
                aria-hidden="true"
              />
            )}
            <span
              className={`${styles.label} ${styles.reserve}`}
              data-reserve={isWaiting ? label : simCopy.slots.waiting}
            >
              {isWaiting ? simCopy.slots.waiting : label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
