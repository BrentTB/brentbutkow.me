/** A two-player game's seats, first mover first. */
export type SeatPair<Slot> = readonly [Slot, Slot]

/** Trades the two seats' entries, so each profile moves to the other seat. */
export function swapSeats<Slot extends string, T>(
  record: Record<Slot, T>,
  [first, second]: SeatPair<Slot>
): Record<Slot, T> {
  return { ...record, [first]: record[second], [second]: record[first] }
}

/** Maps both seats, keeping the pair's shape. */
export const mapSeats = <Slot, T>(
  [first, second]: SeatPair<Slot>,
  render: (slot: Slot, index: number) => T
): readonly [T, T] => [render(first, 0), render(second, 1)]
