import { GRID, TEXT_SHIELD } from './config'
import type { Field } from './field'

/** A box to dim behind: a line of page text or a marked element. Page coordinates, viewport ones when pinned. */
export interface ShieldBox {
  left: number
  top: number
  right: number
  bottom: number
  /** True inside a fixed/sticky container, so it doesn't move with the scroll. */
  pinned: boolean
}

const lower = (mask: Float32Array, i: number, v: number) => {
  if (v < mask[i]) mask[i] = v
}

/**
 * Rewrites `field.mask` so light dims behind every shield box at the current scroll. Unpinned boxes
 * sit on page rows; pinned ones sit at a viewport position, so their page row follows `scrollY`.
 */
export function shieldText(
  field: Field,
  boxes: readonly ShieldBox[],
  scrollX: number,
  scrollY: number
): void {
  const { cols, rows, topRow, mask } = field
  const { cellWidth: cw, cellHeight: ch } = GRID
  const { padding, behind, edge } = TEXT_SHIELD
  mask.fill(1)
  for (const b of boxes) {
    const dx = b.pinned ? 0 : scrollX
    const dy = b.pinned ? scrollY : 0
    const c0 = Math.floor((b.left - dx - padding) / cw)
    const c1 = Math.floor((b.right - dx + padding) / cw)
    const r0 = Math.floor((b.top + dy - padding) / ch) - topRow
    const r1 = Math.floor((b.bottom + dy + padding) / ch) - topRow
    if (c1 < -1 || r1 < -1 || c0 > cols || r0 > rows) continue
    for (let row = Math.max(0, r0 - 1); row <= Math.min(rows - 1, r1 + 1); row++) {
      const inRows = row >= r0 && row <= r1
      for (let col = Math.max(0, c0 - 1); col <= Math.min(cols - 1, c1 + 1); col++) {
        lower(mask, row * cols + col, inRows && col >= c0 && col <= c1 ? behind : edge)
      }
    }
  }
}
