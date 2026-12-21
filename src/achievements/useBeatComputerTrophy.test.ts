import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useBeatComputerTrophy } from './useBeatComputerTrophy'
import { getProgress, VisitorAchievement } from './visitor-achievements'

afterEach(() => localStorage.clear())

const COMPUTER = 'two'
const HUMAN = 'one'

type Props = { computer: string | null; winner: string | null }

function renderTrophy(initial: Props) {
  return renderHook(({ computer, winner }: Props) => useBeatComputerTrophy(computer, winner), {
    initialProps: initial,
  })
}

describe('useBeatComputerTrophy', () => {
  it('unlocks when the human wins against the computer', () => {
    const { rerender } = renderTrophy({ computer: COMPUTER, winner: null })
    rerender({ computer: COMPUTER, winner: HUMAN })
    expect(getProgress().unlocked).toEqual([VisitorAchievement.beatComputer])
  })

  it.each([
    ['the computer wins', COMPUTER, COMPUTER],
    ['there is no computer (two-player or online)', null, HUMAN],
  ])('does nothing when %s', (_, computer, winner) => {
    const { rerender } = renderTrophy({ computer, winner: null })
    rerender({ computer, winner })
    expect(getProgress().unlocked).toEqual([])
  })

  it('ignores switching to the computer with a two-player win still on the board', () => {
    const { rerender } = renderTrophy({ computer: null, winner: null })
    rerender({ computer: null, winner: HUMAN })
    rerender({ computer: COMPUTER, winner: HUMAN })
    expect(getProgress().unlocked).toEqual([])
  })

  it("ignores swapping the computer's seat after it won", () => {
    const { rerender } = renderTrophy({ computer: COMPUTER, winner: null })
    rerender({ computer: COMPUTER, winner: COMPUTER })
    rerender({ computer: HUMAN, winner: COMPUTER })
    expect(getProgress().unlocked).toEqual([])
  })
})
