import { isRecord } from '../utils/is-record'

type Box = { x: number; y: number; width: number; height: number }

/** The part of the screen a window's page takes up, in screen pixels. */
export type Pane = Box & {
  /** The whole browser window the page is in. */
  frame: Box
  /** Whether a pointer has shown exactly where the page is. Otherwise it is taken to fill its window. */
  measured: boolean
}

export type Peer = { id: string; pane: Pane; seenAt: number }

export type LinkMessage = { id: string; pane: Pane | null }

/** A window that has said nothing for this long is gone. */
export const PEER_TIMEOUT_MS = 1500

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const MAX_ID_LENGTH = 64

function parseBox(data: unknown): Box | null {
  if (!isRecord(data)) return null
  const { x, y, width, height } = data
  if (!isNumber(x) || !isNumber(y) || !isNumber(width) || !isNumber(height)) return null
  return { x, y, width, height }
}

/** Reads a message from another window. An older version of the site may be open in it. */
export function parseMessage(data: unknown): LinkMessage | null {
  if (!isRecord(data) || typeof data.id !== 'string' || data.id.length > MAX_ID_LENGTH) return null
  if (data.pane === null) return { id: data.id, pane: null }
  const box = parseBox(data.pane)
  if (!box || !isRecord(data.pane)) return null
  const frame = parseBox(data.pane.frame)
  if (!frame) return null
  return { id: data.id, pane: { ...box, frame, measured: data.pane.measured === true } }
}

/** The other windows, after one of them has spoken. A null pane is a goodbye. */
export function updatePeers(peers: Peer[], { id, pane }: LinkMessage, now: number): Peer[] {
  const others = peers.filter((peer) => peer.id !== id && now - peer.seenAt < PEER_TIMEOUT_MS)
  return pane ? [...others, { id, pane, seenAt: now }] : others
}

/** How many screen pixels an unzoomed page can have to each of its own. */
const SCREEN_SCALES = [1, 1.25, 1.5, 2, 3]

/**
 * How far the page is zoomed. `pixelRatio` mixes that with the screen's own scale, so this takes the most
 * zoom at which the page still fits its window's height.
 */
export function zoomOf({ height, frame }: Pane, pixelRatio: number): number {
  const zooms = SCREEN_SCALES.map((scale) => pixelRatio / scale)
  return zooms.find((zoom) => height * zoom <= frame.height) ?? 1
}

/** Room for rounding when two panes are added up. */
const SLACK = 1.05

/**
 * Whether the other page is in a tab behind this one: both are in one window, and too wide to be side by
 * side in it. Half of a split window can go on calling itself visible after its tab is left.
 */
export function isBehind(own: Pane, other: Pane, zoom: number): boolean {
  const a = own.frame
  const b = other.frame
  const sameWindow = a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height
  return sameWindow && (own.width + other.width) * zoom > a.width * SLACK
}

const GLYPHS = 'アイウエオカキクケコサシスセソ0123456789{}[]<>/=+*$#~'
const STRANDS = 18
const GLYPHS_PER_STRAND = 4
const TRIP_MS = 5200
/** How far behind the glyph in front each one flies, as a part of the trip. */
const GAP = 0.03
/** How far a strand bows out from the straight line. */
const BOW_PX = 90
/** The part of a pane, from its edges in, where no strand starts or ends. */
const MARGIN = 0.1
/** Every third strand stands out from the rest. */
const BRIGHT = 1
const QUIET = 0.75

export type StreamGlyph = { character: string; x: number; y: number; alpha: number }

// The same number for the same glyph in every window.
const scatter = (index: number, salt: number): number => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453
  return value - Math.floor(value)
}

const centreOf = ({ x, y, width, height }: Pane) => ({ x: x + width / 2, y: y + height / 2 })

/**
 * How much of the smaller pane the two share before one of them has to be in the wrong place. A half that
 * looks centred in a split window always covers at least half of the other one, or of itself.
 */
const SAME_PLACE = 0.45

function sharedPart(a: Pane, b: Pane): number {
  const width = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)
  const height = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)
  if (width <= 0 || height <= 0) return 0
  return (width * height) / Math.min(a.width * a.height, b.width * b.height)
}

/**
 * Moves apart two panes that seem to be in the same place. The halves of a split window both report the
 * window's own position, so until a pointer has measured a half it looks centred in the window. A measured
 * half gives the other one away: that has to be on the far side of the middle. With neither measured, `a`
 * is taken to be on the left. Both windows have to give `a` and `b` in the same order.
 */
export function settlePanes(a: Pane, b: Pane): [Pane, Pane] {
  if ((a.measured && b.measured) || sharedPart(a, b) < SAME_PLACE) return [a, b]
  if (!a.measured && !b.measured) {
    return [
      { ...a, x: a.x - a.width / 2 },
      { ...b, x: b.x + b.width / 2 },
    ]
  }
  const [known, unknown] = a.measured ? [a, b] : [b, a]
  const onTheRight = centreOf(known).x <= centreOf(unknown).x
  const moved = { ...unknown, x: onTheRight ? known.x + known.width : known.x - unknown.width }
  return a.measured ? [a, moved] : [moved, b]
}

/** A spot somewhere in a pane, away from its edges. */
const spotIn = ({ x, y, width, height }: Pane, across: number, down: number) => ({
  x: x + width * (MARGIN + across * (1 - 2 * MARGIN)),
  y: y + height * (MARGIN + down * (1 - 2 * MARGIN)),
})

/**
 * The glyphs flying between two windows at a moment, in screen pixels: a few short strands, each from its
 * own spot in one window to its own spot in the other, with new spots for every trip. It depends only on
 * the clock and the two panes, so both windows work out the same picture and each draws the part it can
 * see. `a` and `b` have to be given in the same order in both.
 */
export function streamBetween(a: Pane, b: Pane, now: number): StreamGlyph[] {
  const centreA = centreOf(a)
  const centreB = centreOf(b)
  if (centreA.x === centreB.x && centreA.y === centreB.y) return []
  return Array.from({ length: STRANDS }, (_, strand) => {
    const speed = 0.75 + scatter(strand, 1) * 0.5
    const trips = (now / TRIP_MS) * speed + scatter(strand, 2)
    const trip = Math.floor(trips) % 997
    const along = trips - Math.floor(trips)
    const spotA = spotIn(a, scatter(strand, trip + 3), scatter(strand, trip + 4))
    const spotB = spotIn(b, scatter(strand, trip + 5), scatter(strand, trip + 6))
    const [from, to] = strand % 2 === 0 ? [spotA, spotB] : [spotB, spotA]
    const dx = to.x - from.x
    const dy = to.y - from.y
    const length = Math.hypot(dx, dy) || 1
    const brightness = strand % 3 === 0 ? BRIGHT : QUIET
    const bow = (scatter(strand, trip + 7) - 0.5) * 2 * BOW_PX
    return Array.from({ length: GLYPHS_PER_STRAND }, (_, place) => {
      // The whole strand is in and out again within the trip.
      const t = Math.min(1, Math.max(0, along * (1 + GAP * GLYPHS_PER_STRAND) - place * GAP))
      const sway = bow * Math.sin(Math.PI * t)
      const pick = Math.floor(
        scatter(strand * 10 + place, Math.floor(trips * 12) % 97) * GLYPHS.length
      )
      return {
        character: GLYPHS[pick],
        x: from.x + dx * t - (dy / length) * sway,
        y: from.y + dy * t + (dx / length) * sway,
        alpha:
          Math.min(1, Math.sin(Math.PI * t) * 3) *
          brightness *
          (1 - place / (GLYPHS_PER_STRAND + 1)),
      }
    })
  }).flat()
}
