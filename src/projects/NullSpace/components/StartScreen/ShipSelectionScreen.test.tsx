import { join } from 'node:path'
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import { compile } from 'sass'
import { ShipSelectionScreen } from './ShipSelectionScreen'
import screenStyles from './ShipSelectionScreen.module.scss'
import barStyles from './StatBar.module.scss'

const DIR = join(process.cwd(), 'src/projects/NullSpace/components/StartScreen')

/** The real stylesheet, with its class names swapped for the ones the module gave the component. */
function applyStyles(file: string, styles: Record<string, string>) {
  const sheet = document.createElement('style')
  sheet.textContent = compile(join(DIR, file)).css.replace(
    /\.([a-z]\w*)/gi,
    (match, name: string) => (styles[name] ? `.${styles[name]}` : match)
  )
  document.head.append(sheet)
}

describe('ShipSelectionScreen', () => {
  afterEach(() => {
    cleanup()
    document.head.replaceChildren()
  })

  it('starts every stat bar on the same line, however long its label', () => {
    applyStyles('ShipSelectionScreen.module.scss', screenStyles)
    applyStyles('StatBar.module.scss', barStyles)
    render(<ShipSelectionScreen onSelect={vi.fn()} />)

    // One grid holds every label and bar, so the longest label sets the column for all of them.
    const rows = ['HP', 'Shield', 'Shield Regen', 'Speed'].map(
      (label) => screen.getByText(label).parentElement!
    )
    for (const row of rows) {
      expect(getComputedStyle(row).display).toBe('contents')
      expect(row.parentElement).toBe(rows[0].parentElement)
    }
    expect(getComputedStyle(rows[0].parentElement!).display).toBe('grid')
  })
})
