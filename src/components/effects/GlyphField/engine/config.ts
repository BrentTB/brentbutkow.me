// Tuning for the Fun-mode glyph field, picked by eye in a live-slider mockup.

/** Character grid. Cell size is in CSS pixels. */
export const GRID = {
  cellWidth: 12,
  cellHeight: 20,
  fontPx: 14,
  /** Resting brightness of the field's glyphs (0–1). */
  brightness: 0.15,
  /** Share of all glyphs swapped for a new one each second. */
  flickerPerSecond: 1.26,
} as const

/** How the canvases follow the page. They scroll with it, and hop to stay around the viewport. */
export const SCROLL_FOLLOW = {
  /** Rows drawn above and below the viewport, so a fast fling has glyphs to run into. */
  spareRows: 12,
  /** Rows the page scrolls before the canvases hop. */
  hopRows: 4,
} as const

/** Blobs that appear on their own. */
export const AMBIENT_BLOB = {
  /** Mean spread speed, px/s, and the full width of its random spread. */
  speed: 160,
  speedSpread: 50,
  lifeSeconds: 8,
  /** Mean gap between blobs; each gap is jittered ±33%. */
  everySeconds: 5.75,
  brightness: 0.75,
  lines: 2,
} as const

/** Blobs dropped by a click: dimmer, smoother, rate-limited and capped. */
export const CLICK_BLOB = {
  brightness: AMBIENT_BLOB.brightness * 0.6,
  /** Multiplier on the ambient raggedness. */
  raggedness: 0.75,
  lines: 1,
  lifeSeconds: 5,
  maxOnScreen: 4,
  cooldownSeconds: 0.4,
  /** How long a capped-out click blob takes to fade away. */
  evictFadeSeconds: 0.8,
} as const

/** Shape of every blob's edge and contour lines. */
export const BLOB_EDGE = {
  /** Raggedness (px of edge displacement) = start + growth × radius, up to max. */
  raggedStart: 41,
  raggedGrowth: 0.36,
  raggedMax: 210,
  /** Size of the edge's bumps, px. */
  bumpSize: 150,
  /** How fast the edge reshapes as the blob grows. */
  ooze: 0.17,
  /** Contour lines: spacing, width and how much each inner line fades. */
  lineGap: 40,
  lineWidth: 17,
  innerLineFade: 0.6,
} as const

/** Gold glow the cursor leaves behind. */
export const CURSOR_GLOW = {
  radius: 56,
  /** Time constant of the trail cooling off, s. */
  coolSeconds: 0.9,
  /** Heat above this draws with a soft gold halo. */
  haloThreshold: 0.22,
  /** Chance per frame that a glyph near the cursor's centre swaps. */
  stirChance: 0.06,
  /** Max px between trail stamps, so fast moves leave an unbroken trail. */
  stampSpacing: 10,
} as const

/** Dims blob light and the cursor's gold glow behind page text, so the text stays readable. */
export const TEXT_SHIELD = {
  /** Share of light let through directly behind text, and in the one-cell soft edge around it. */
  behind: 0.2,
  edge: 0.55,
  /** Extra room around each line of text, px. */
  padding: 6,
  /** Quiet time after a DOM change before text positions are re-read, ms. */
  rereadDelayMs: 150,
} as const
