// Fixed-size min/max-bucketed ring for the depth strip chart: O(1) memory for any run length.
// Each pushed sample is a per-slice {depth, maxDepth} envelope; when the buffer fills, adjacent
// buckets merge pairwise and the per-bucket sample span doubles — a zoom-out, never a drop.

export interface DepthBucket {
  min: number
  max: number
}

export class DepthSeries {
  private readonly bucketList: DepthBucket[] = []
  private span = 1
  private pending: DepthBucket | null = null
  private pendingCount = 0
  private total = 0
  private peak = 0

  constructor(private readonly capacity = 512) {}

  push(depth: number, maxDepth: number): void {
    this.total++
    if (maxDepth > this.peak) this.peak = maxDepth
    if (this.pending === null) {
      this.pending = { min: depth, max: maxDepth }
      this.pendingCount = 1
    } else {
      if (depth < this.pending.min) this.pending.min = depth
      if (maxDepth > this.pending.max) this.pending.max = maxDepth
      this.pendingCount++
    }
    if (this.pendingCount < this.span) return
    this.bucketList.push(this.pending)
    this.pending = null
    this.pendingCount = 0
    if (this.bucketList.length < this.capacity) return
    // Full: merge neighbor pairs in place and double the span.
    for (let i = 0; i < this.bucketList.length / 2; i++) {
      const a = this.bucketList[2 * i]
      const b = this.bucketList[2 * i + 1]
      this.bucketList[i] = { min: Math.min(a.min, b.min), max: Math.max(a.max, b.max) }
    }
    this.bucketList.length = this.bucketList.length / 2
    this.span *= 2
  }

  /** Completed buckets plus the partial one, oldest first. */
  buckets(): readonly DepthBucket[] {
    return this.pending === null ? this.bucketList : [...this.bucketList, this.pending]
  }

  /** Highest maxDepth ever pushed (survives merging). */
  peakDepth(): number {
    return this.peak
  }

  /** Total samples pushed — a cheap change marker for redraw effects. */
  count(): number {
    return this.total
  }

  clear(): void {
    this.bucketList.length = 0
    this.span = 1
    this.pending = null
    this.pendingCount = 0
    this.total = 0
    this.peak = 0
  }
}
