import { ReactNode, useState } from 'react'
import { useMediaQuery } from '../../../../components/utils/useMediaQuery'
import { MaterialId } from '../../pixel-world.types'
import { PALETTE_SHEET_QUERY, simCopy } from '../../data'
import { MATERIALS } from '../../engine/materials'
import { materialTexture } from '../../engine/palette'
import { useFavouriteSlots } from '../../useFavouriteSlots'
import { MaterialSlots } from '../MaterialSlots/MaterialSlots'
import { MaterialPicker } from './MaterialPicker'
import { MaterialSheet } from './MaterialSheet'
import styles from './Palette.module.scss'

type PaletteProps = {
  selected: MaterialId
  onSelect(material: MaterialId): void
  /**
   * Whether the material is what the pointer is currently laying down, which is true with the paint tool in
   * hand and false with a force tool. It marks the chip, and exactly one of the chip and the tool dropdown
   * beside it is ever marked: a force tool ignores the material entirely.
   */
  materialActive?: boolean
  /**
   * Rendered on the material chip's own line, where the palette is a sheet. The page puts the force buttons
   * here: on a phone choosing a tool and choosing a material are the same move, and the two belong on one line
   * rather than stacked. Nothing on a desktop, where the buttons sit in the tool column beside the world.
   */
  beside?: ReactNode
}

export function Palette({ selected, onSelect, materialActive = true, beside }: PaletteProps) {
  const { slots, assign } = useFavouriteSlots()
  const [waiting, setWaiting] = useState<number | null>(null)
  const [editMode, setEditMode] = useState(false)
  // A slot already waiting is being edited however it was asked for, so Cancel is always there to back out.
  const editing = editMode || waiting !== null
  const [sheetOpen, setSheetOpen] = useState(false)
  // A sheet where there is no room for the grid, the grid where there is. Rendering both and hiding one with
  // CSS would keep a second copy of every swatch in a page that is short of room to begin with.
  const asSheet = useMediaQuery(PALETTE_SHEET_QUERY)

  const stopEditing = () => {
    setEditMode(false)
    setWaiting(null)
  }

  // Picking a material fills a waiting slot rather than only moving the brush, which is what makes a slot
  // something you set by pointing at what you want in it.
  const pick = (material: MaterialId) => {
    if (waiting !== null) {
      assign(waiting, material)
    }
    stopEditing()
    onSelect(material)
  }

  return (
    <div className={styles.palette}>
      {asSheet ? (
        <div className={styles.chipRow}>
          <button
            type="button"
            className={`${styles.current}${materialActive ? ` ${styles.currentActive}` : ''}`}
            aria-haspopup="dialog"
            aria-expanded={sheetOpen}
            aria-label={`${simCopy.picker.open}. ${MATERIALS[selected].label}`}
            onClick={() => setSheetOpen(true)}
          >
            <span
              className={styles.chip}
              style={{ backgroundImage: materialTexture(selected) }}
              aria-hidden="true"
            />
            <span className={styles.currentLabel}>{MATERIALS[selected].label}</span>
            <span className={styles.caret} aria-hidden="true">
              ▾
            </span>
          </button>
          {beside}
        </div>
      ) : (
        <MaterialPicker selected={selected} onSelect={pick} />
      )}

      {/* Kept under the swatches rather than in the tab row: these are the ones you reach for without
          looking, and they should sit still while the tabs above them change what is on show. */}
      <MaterialSlots
        slots={slots}
        waiting={waiting}
        editing={editing}
        onToggleEdit={() => (editing ? stopEditing() : setEditMode(true))}
        selected={selected}
        onUse={(index) => {
          const held = slots[index]
          if (held !== null) onSelect(held)
        }}
        onAssign={(index) => {
          setWaiting((current) => (current === index ? null : index))
          // On a phone there is no grid on screen to choose from, so filling a slot opens the picker.
          if (asSheet) setSheetOpen(true)
        }}
      />

      {sheetOpen && (
        <MaterialSheet
          selected={selected}
          onSelect={pick}
          onClose={() => {
            setSheetOpen(false)
            // Dropped without a pick: let go of the slot too, or the next material chosen for the brush alone
            // would silently drop into a slot the visitor had walked away from.
            stopEditing()
          }}
        />
      )}
    </div>
  )
}
