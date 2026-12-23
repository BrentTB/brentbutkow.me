type Label = {
  /** Where the label's top edge would sit if it had the column to itself. */
  desiredTop: number
  height: number
}

/**
 * Places a column of labels as close as possible to where each wants to be, in the order given, with
 * none overlapping and none above zero. Labels that collide settle into a block centred on what they
 * all asked for, rather than each shoving the next one further down.
 */
export function packLabels(labels: Label[], gap: number): number[] {
  // Subtracting the room every earlier label needs turns "no overlap" into "never decreasing", which
  // pooling neighbours into their average solves exactly.
  const blocks: { sum: number; count: number }[] = []
  const offsets: number[] = []
  let offset = 0

  for (const { desiredTop, height } of labels) {
    offsets.push(offset)
    blocks.push({ sum: desiredTop - offset, count: 1 })
    offset += height + gap
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1]
      const previous = blocks[blocks.length - 2]
      if (previous.sum / previous.count <= last.sum / last.count) break
      blocks.splice(-2, 2, { sum: previous.sum + last.sum, count: previous.count + last.count })
    }
  }

  const packed = blocks.flatMap(({ sum, count }) =>
    new Array<number>(count).fill(Math.max(0, sum / count))
  )
  return packed.map((top, index) => top + offsets[index])
}
