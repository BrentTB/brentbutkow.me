import { useEffect, useRef } from 'react'
import { unlock, VisitorAchievement } from './visitor-achievements'

/**
 * Unlocks the "beat the computer" trophy at the moment a game against the computer ends with the
 * other side winning. `computer` is null outside one-player games; `winner` is null until someone
 * wins. Only the change from no winner to a winner counts, so switching opponent or starter with a
 * finished board still showing doesn't.
 */
export function useBeatComputerTrophy<P>(computer: P | null, winner: P | null) {
  const previousWinner = useRef(winner)

  useEffect(() => {
    const justWon = previousWinner.current === null && winner !== null
    previousWinner.current = winner
    if (justWon && computer !== null && winner !== computer) {
      unlock(VisitorAchievement.beatComputer)
    }
  }, [computer, winner])
}
