/** How one colour looks: its fill, and the shape that tells it apart without the colour. */
export type SeatLook = {
  /** Comma-separated rgb, for `rgb()` and `rgba()`. */
  rgb: string
  /** An SVG path in a square one unit wide. */
  mark: string
}

/** Clockwise from the top left: blue circle, yellow diamond, red triangle, green square. */
export const SEAT_LOOKS: readonly SeatLook[] = [
  { rgb: '86, 144, 255', mark: 'M.3 .5a.2 .2 0 1 0 .4 0a.2 .2 0 1 0-.4 0z' },
  { rgb: '245, 204, 74', mark: 'M.5 .24L.76 .5L.5 .76L.24 .5z' },
  { rgb: '242, 98, 92', mark: 'M.5 .27L.75 .69H.25z' },
  { rgb: '78, 194, 128', mark: 'M.32 .32H.68V.68H.32z' },
]
