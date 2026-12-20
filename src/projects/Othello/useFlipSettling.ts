import { useEffect, useState } from 'react'
import { prefersReducedMotion } from './components/Board/flip-timing'

/**
 * Whether the discs are still turning over from the latest change to the board.
 *
 * `positionKey` changes with every new position; `cascadeMs` is how long that change's flips run.
 * While it is true the board takes no moves, so nobody captures a disc halfway through its turn.
 * Under reduced motion the discs snap, so it clears at once.
 */
export function useFlipSettling(positionKey: number, cascadeMs: number): boolean {
  const [settled, setSettled] = useState(positionKey)

  useEffect(() => {
    const timer = setTimeout(() => setSettled(positionKey), prefersReducedMotion() ? 0 : cascadeMs)
    return () => clearTimeout(timer)
  }, [positionKey, cascadeMs])

  return settled !== positionKey && cascadeMs > 0
}
