// The arrays upgrade: one program-global integer-indexed tape. Unwritten cells read 0, negative
// indexes are fine, and the number of distinct written cells is capped so hostile programs hit a
// clean tapeLimit instead of exhausting memory.
export interface TapeEntry {
  index: bigint
  value: bigint
}

export class QtsTape {
  private cells = new Map<bigint, bigint>()

  constructor(private readonly maxCells: number) {}

  read(index: bigint): bigint {
    return this.cells.get(index) ?? 0n
  }

  /** Returns false when the write would exceed the distinct-cell cap. */
  write(index: bigint, value: bigint): boolean {
    if (!this.cells.has(index) && this.cells.size >= this.maxCells) return false
    this.cells.set(index, value)
    return true
  }

  get size(): number {
    return this.cells.size
  }

  /** Written cells sorted by index (for the scopes panel and tests). */
  entries(limit = Infinity): TapeEntry[] {
    const all = [...this.cells.entries()].map(([index, value]) => ({ index, value }))
    all.sort((a, b) => (a.index < b.index ? -1 : a.index > b.index ? 1 : 0))
    return all.length > limit ? all.slice(0, limit) : all
  }

  /** Plain-data copy for snapshots (Map + bigint are structured-clone-able). */
  toMap(): Map<bigint, bigint> {
    return new Map(this.cells)
  }
}
