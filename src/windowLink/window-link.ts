import { isRecord } from '../utils/is-record'

/** The part of the screen a window's page takes up, in screen pixels. */
export type Pane = {
  x: number
  y: number
  width: number
  height: number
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

/** Reads a message from another window. An older version of the site may be open in it. */
export function parseMessage(data: unknown): LinkMessage | null {
  if (!isRecord(data) || typeof data.id !== 'string' || data.id.length > MAX_ID_LENGTH) return null
  if (data.pane === null) return { id: data.id, pane: null }
  if (!isRecord(data.pane)) return null
  const { x, y, width, height } = data.pane
  if (!isNumber(x) || !isNumber(y) || !isNumber(width) || !isNumber(height)) return null
  return { id: data.id, pane: { x, y, width, height, measured: data.pane.measured === true } }
}

/** The other windows, after one of them has spoken. A null pane is a goodbye. */
export function updatePeers(peers: Peer[], { id, pane }: LinkMessage, now: number): Peer[] {
  const others = peers.filter((peer) => peer.id !== id && now - peer.seenAt < PEER_TIMEOUT_MS)
  return pane ? [...others, { id, pane, seenAt: now }] : others
}

const GLYPHS = 'アイウエオカキクケコサシスセソ0123456789{}[]<>/=+*$#~'
const GLYPHS_PER_STREAM = 130
const TRIP_MS = 3600
const SPREAD_PX = 110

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

/**
 * The glyphs flying between two windows at a moment, in screen pixels. It depends only on the clock and
 * the two panes, so both windows work out the same picture and each draws the part it can see. `a` and
 * `b` have to be given in the same order in both.
 */
export function streamBetween(a: Pane, b: Pane, now: number): StreamGlyph[] {
  const from = centreOf(a)
  const to = centreOf(b)
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length === 0) return []
  return Array.from({ length: GLYPHS_PER_STREAM }, (_, index) => {
    const speed = 0.75 + scatter(index, 1) * 0.5
    const trips = (now / TRIP_MS) * speed + scatter(index, 2)
    const along = trips - Math.floor(trips)
    const t = index % 2 === 0 ? along : 1 - along
    // Bunched at both ends and loose in the middle.
    const sway = (scatter(index, 3) - 0.5) * 2 * SPREAD_PX * Math.sin(Math.PI * t)
    const pick = Math.floor(scatter(index, Math.floor(trips * 12) % 97) * GLYPHS.length)
    return {
      character: GLYPHS[pick],
      x: from.x + dx * t - (dy / length) * sway,
      y: from.y + dy * t + (dx / length) * sway,
      alpha: Math.min(1, Math.sin(Math.PI * along) * 2.5),
    }
  })
}
