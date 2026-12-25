import { useCallback, useMemo, useState } from 'react'
import { Placement, isLegal, legalMoves, reachOf } from './engine/board'
import { GameState, turnOf } from './engine/game'
import { FLIPPED, ORIENTATIONS, ORIENTATIONS_OF, TURNED } from './engine/pieces'
import { Spot, aimAt, clampSpot, respin } from './aim'

type Held = {
  /** The position it was picked up in. Any other position means it has been put back. */
  game: GameState
  orientation: number
  /** Where it is aimed, or null until it has been over the board. */
  spot: Spot | null
  /** Aimed with the arrow keys, so the spot is read out. A pointer would read out every square it crosses. */
  byKeyboard: boolean
}

/** The piece as the rest of the page needs it. */
export type HeldPiece = {
  piece: number
  orientation: number
  spot: Spot | null
  fits: boolean
  byKeyboard: boolean
}

/**
 * The piece the person on turn has picked up: which way up it is and where it is aimed. It goes back in
 * the hand by itself when the position changes. `canHold` is false while it is nobody's turn here.
 */
export function useHeldPiece(game: GameState, canHold: boolean) {
  const [state, setState] = useState<Held | null>(null)
  const held = canHold && state !== null && state.game === game ? state : null

  const { size } = game.table
  const seat = turnOf(game)
  const reach = useMemo(() => reachOf(game, seat), [game, seat])

  const placementAt = useCallback(
    (orientation: number, { x, y }: Spot): Placement => ({ orientation, cell: y * size + x }),
    [size]
  )
  /* `isLegal` reads a cell number, so a spot off the left edge would pass for one on the row above. */
  const fitsAt = useCallback(
    (orientation: number, spot: Spot): boolean =>
      spot.x >= 0 &&
      spot.x + ORIENTATIONS[orientation].width <= size &&
      isLegal(game, seat, placementAt(orientation, spot), reach),
    [game, seat, reach, size, placementAt]
  )

  /** Picks a piece up, or puts it back if it is the one already held. */
  const pick = useCallback(
    (piece: number) => {
      if (!canHold) return
      setState((current) => {
        const isHeld =
          current !== null &&
          current.game === game &&
          ORIENTATIONS[current.orientation].piece === piece
        if (isHeld) return null
        return { game, orientation: ORIENTATIONS_OF[piece][0], spot: null, byKeyboard: false }
      })
    },
    [canHold, game]
  )

  const drop = useCallback(() => setState(null), [])

  /** Changes the held piece, if there is one in this position. */
  const update = useCallback(
    (change: (current: Held) => Held) =>
      setState((current) =>
        current === null || current.game !== game || !canHold ? current : change(current)
      ),
    [game, canHold]
  )

  const spin = useCallback(
    (table: readonly number[]) =>
      update((current) => {
        const orientation = table[current.orientation]
        return {
          ...current,
          orientation,
          spot: current.spot && respin(current.spot, current.orientation, orientation, size),
        }
      }),
    [update, size]
  )
  const turn = useCallback(() => spin(TURNED), [spin])
  const flip = useCallback(() => spin(FLIPPED), [spin])

  /** Aims at a point on the board, measured in squares from its top left. */
  const aim = useCallback(
    (point: Spot) =>
      update((current) => {
        const spot = aimAt(point, current.orientation, size, (candidate) =>
          fitsAt(current.orientation, candidate)
        )
        const isSame = current.spot?.x === spot.x && current.spot.y === spot.y
        return isSame && !current.byKeyboard ? current : { ...current, spot, byKeyboard: false }
      }),
    [update, size, fitsAt]
  )

  /** Moves the piece by whole squares. The first press puts it on the board, somewhere it fits if it can. */
  const nudge = useCallback(
    (dx: number, dy: number) =>
      update((current) => {
        const { orientation, spot } = current
        if (spot !== null) {
          const next = clampSpot({ x: spot.x + dx, y: spot.y + dy }, orientation, size)
          return { ...current, spot: next, byKeyboard: true }
        }
        const opening = legalMoves(game, seat, reach).find(
          (move) => move.orientation === orientation
        )
        const middle = Math.floor(size / 2)
        const start =
          opening === undefined
            ? clampSpot({ x: middle, y: middle }, orientation, size)
            : { x: opening.cell % size, y: Math.floor(opening.cell / size) }
        return { ...current, spot: start, byKeyboard: true }
      }),
    [update, size, game, seat, reach]
  )

  const piece: HeldPiece | null = held && {
    piece: ORIENTATIONS[held.orientation].piece,
    orientation: held.orientation,
    spot: held.spot,
    fits: held.spot !== null && fitsAt(held.orientation, held.spot),
    byKeyboard: held.byKeyboard,
  }

  return {
    held: piece,
    /** The legal placement the piece is aimed at, or null when there is nothing to play yet. */
    placement: held?.spot && piece?.fits ? placementAt(held.orientation, held.spot) : null,
    pick,
    drop,
    turn,
    flip,
    aim,
    nudge,
  }
}
