import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { RecallMap } from './RecallMap'
import { STATE_GRID_COLS, STATE_GRID_ROWS, stateGrid } from '../us-state-grid'
import { EU_GRID_COLS, EU_GRID_ROWS, euCountryGrid } from '../eu-country-grid'

const byState = [
  { label: 'CA', count: 20 },
  { label: 'TX', count: 5 },
]

const byAffectedCountry = [
  { label: 'DE', count: 12 },
  { label: 'IE', count: 3 },
]

const renderUs = (props: Partial<Parameters<typeof RecallMap>[0]> = {}) =>
  render(
    <RecallMap
      tiles={stateGrid}
      rows={STATE_GRID_ROWS}
      cols={STATE_GRID_COLS}
      ariaLabel="US food recalls by state"
      counts={byState}
      activeCode=""
      onSelect={() => {}}
      {...props}
    />
  )

describe('RecallMap', () => {
  afterEach(cleanup)

  it('renders a labelled tile per state, including zero-recall states', () => {
    renderUs()
    expect(screen.getByRole('button', { name: 'California: 20 recalls' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Texas: 5 recalls' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Wyoming: 0 recalls' })).toBeTruthy()
  })

  it('carries the tooltip as data-tooltip, never the delayed native title', () => {
    renderUs()
    const tile = screen.getByRole('button', { name: 'California: 20 recalls' })
    // The CSS ::after reads data-tooltip for an instant hover tooltip; a native title would sit
    // behind the browser's fixed ~1s hover delay (and double-announce for screen readers).
    expect(tile.getAttribute('data-tooltip')).toBe('California: 20 recalls')
    expect(tile.hasAttribute('title')).toBe(false)
  })

  it('selects a state on click', () => {
    const onSelect = vi.fn()
    renderUs({ onSelect })
    fireEvent.click(screen.getByRole('button', { name: 'California: 20 recalls' }))
    expect(onSelect).toHaveBeenCalledWith('CA')
  })

  it('clears the filter when the active state is clicked again', () => {
    const onSelect = vi.fn()
    renderUs({ onSelect, activeCode: 'CA' })
    const california = screen.getByRole('button', { name: 'California: 20 recalls' })
    expect(california.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(california)
    expect(onSelect).toHaveBeenCalledWith('')
  })

  it('renders the EU country grid with the same interaction model', () => {
    const onSelect = vi.fn()
    render(
      <RecallMap
        tiles={euCountryGrid}
        rows={EU_GRID_ROWS}
        cols={EU_GRID_COLS}
        ariaLabel="EU food recalls by country"
        counts={byAffectedCountry}
        activeCode=""
        onSelect={onSelect}
      />
    )
    expect(screen.getByRole('group', { name: 'EU food recalls by country' })).toBeTruthy()
    // A tile per grid entry, zero-count ones included (Malta has no recalls in the fixture).
    expect(screen.getAllByRole('button')).toHaveLength(euCountryGrid.length)
    expect(screen.getByRole('button', { name: 'Germany: 12 recalls' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Malta: 0 recalls' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ireland: 3 recalls' }))
    expect(onSelect).toHaveBeenCalledWith('IE')
  })
})

/** The z-index a flat stylesheet rule gives `selector`, from the first rule whose selector list names it. */
function zIndexFor(css: string, selector: string): number | null {
  for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const names = selectors
      .replace(/\/\/.*$/gm, '')
      .split(',')
      .map((name) => name.trim())
    if (!names.includes(selector)) continue
    const match = body.match(/z-index:\s*(\d+)/)
    if (match) return Number(match[1])
  }
  return null
}

// Tiles are listed column by column, so any tile in a later column paints over an earlier tile's
// bubble unless the hovered tile is lifted. Jsdom cannot paint, so this reads the stylesheet.
describe('RecallMap tooltip stacking', () => {
  // Vitest runs from the repo root; jsdom's import.meta.url is not a file URL.
  const css = readFileSync(
    join(process.cwd(), 'src/projects/RecallRadar/components/RecallMap.module.scss'),
    'utf8'
  )
  const active = zIndexFor(css, '.active') ?? 0

  it('lifts a hovered tile above every other tile, the selected one included', () => {
    expect(zIndexFor(css, '.tile:hover')).toBeGreaterThan(active)
  })

  it('lifts a keyboard-focused tile the same way', () => {
    expect(zIndexFor(css, '.tile:focus-visible')).toBeGreaterThan(active)
  })
})
