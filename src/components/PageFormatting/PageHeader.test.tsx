import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { FUN_MODE_CLASS } from '../../modes/fun-mode'
import { PageHeader } from './PageHeader'

const TITLE = 'Professional Experience'

const renderHeader = () =>
  render(
    <FunModeProvider>
      <MemoryRouter initialEntries={['/experience']}>
        <PageHeader title={TITLE} />
      </MemoryRouter>
    </FunModeProvider>
  )

describe('PageHeader', () => {
  beforeEach(() => localStorage.clear())
  afterEach(cleanup)

  it('renders the plain title in Professional mode', () => {
    renderHeader()
    const heading = screen.getByRole('heading', { level: 1 })
    expect(heading.textContent).toBe(TITLE)
  })

  it('types the title out in Fun mode but keeps the heading named by the whole title', () => {
    localStorage.setItem(FUN_MODE_CLASS, 'true')
    renderHeader()
    const heading = screen.getByRole('heading', { level: 1, name: TITLE })
    // A prompt glyph plus one span per character.
    expect(heading.children).toHaveLength(TITLE.length + 1)
  })
})
