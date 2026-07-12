import { describe, it, expect, afterEach, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

afterEach(cleanup)
import { BATCH_SIZE, BatchPanel } from './BatchPanel'
import { brawler } from '../../bots/house/brawler'
import { sittingDuck } from '../../bots/house/sitting-duck'

const NAMES: [string, string] = [brawler.name, sittingDuck.name]

function renderPanel(onLoadSeed = vi.fn()) {
  render(
    <BatchPanel
      botAId={brawler.id}
      botBId={sittingDuck.id}
      botNames={NAMES}
      onLoadSeed={onLoadSeed}
    />
  )
  return { onLoadSeed }
}

describe('BatchPanel', () => {
  it('runs the batch and renders one row per seed plus the W/L tally', async () => {
    renderPanel()
    fireEvent.click(screen.getByRole('button', { name: `Run ${BATCH_SIZE} seeds` }))
    await waitFor(() => {
      expect(screen.getAllByRole('row')).toHaveLength(BATCH_SIZE + 1) // + header row
    })
    // The tally line reads "<A> n — <B> m" across styled spans; check the whole paragraph.
    const tally = screen.getByText(NAMES[0], { selector: 'span' }).closest('p')
    expect(tally?.textContent).toMatch(new RegExp(`${NAMES[0]} \\d+ — ${NAMES[1]} \\d+`))
  })

  it('clicking a seed row hands that seed back for loading', async () => {
    const { onLoadSeed } = renderPanel()
    fireEvent.click(screen.getByRole('button', { name: `Run ${BATCH_SIZE} seeds` }))
    const seedButtons = await waitFor(() => {
      const buttons = screen.getAllByRole('button', { name: /Load the match for seed/ })
      expect(buttons.length).toBe(BATCH_SIZE)
      return buttons
    })
    fireEvent.click(seedButtons[3])
    expect(onLoadSeed).toHaveBeenCalledWith(Number(seedButtons[3].textContent))
  })
})
