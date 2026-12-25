import { Placement, Table, cellCountOf, isOnBoard } from './board'

/** The move a seat with nowhere to build makes. */
export const PASS_WIRE = -1

/** A placement as one integer: which way up, then where. */
export const toWire = (table: Table, { orientation, cell }: Placement): number =>
  orientation * cellCountOf(table) + cell

/** Reads a wire value back. Null for a pass, and for anything that is not a placement on this board. */
export function fromWire(table: Table, wire: number): Placement | null {
  if (!Number.isInteger(wire) || wire < 0) return null
  const cellCount = cellCountOf(table)
  const placement = { orientation: Math.floor(wire / cellCount), cell: wire % cellCount }
  return isOnBoard(table, placement) ? placement : null
}
