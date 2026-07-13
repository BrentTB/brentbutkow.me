// Original-coordinate spans: every token and instruction points back into the raw, pre-stripped
// source, so errors and the step debugger highlight real editor positions.
export interface SourceSpan {
  line: number
  colStart: number
  colEnd: number
}

// A source line with comments/whitespace removed; cols maps each kept char back to its original
// column so spans survive the stripping.
export interface StrippedLine {
  line: number
  text: string
  cols: number[]
}

/** Span of `length` stripped chars starting at `index`, in original coordinates. */
export function spanAt(stripped: StrippedLine, index: number, length = 1): SourceSpan {
  const { line, text, cols } = stripped
  if (text.length === 0) return { line, colStart: 0, colEnd: 1 }
  if (index >= text.length) {
    // Points just past the last real char — "the code ended here" errors.
    const last = cols[text.length - 1]
    return { line, colStart: last + 1, colEnd: last + 2 }
  }
  const endIndex = Math.min(index + Math.max(length, 1), text.length) - 1
  return { line, colStart: cols[index], colEnd: cols[endIndex] + 1 }
}
