import { afterEach, describe, it, expect } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { jokes } from '../../../../data/jokes'
import { JokeTypes, jokeTypeLabels } from '../../../../data/jokes.types'
import { FunModeContext } from '../../../../contexts/useFunMode'
import { Jokes } from './Jokes'

const renderJokes = () =>
  render(
    <FunModeContext.Provider value={{ isFunMode: true, setIsFunMode: () => {} }}>
      <Jokes />
    </FunModeContext.Provider>
  )

const jokeText = () => document.querySelector('[aria-live]')?.textContent

describe('Jokes', () => {
  afterEach(cleanup)

  it('marks only the selected category as pressed', () => {
    renderJokes()
    const all = screen.getByRole('button', { name: 'All' })
    const dad = screen.getByRole('button', { name: jokeTypeLabels[JokeTypes.dad] })
    expect(all.getAttribute('aria-pressed')).toBe('true')
    expect(dad.getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(dad)
    expect(dad.getAttribute('aria-pressed')).toBe('true')
    expect(all.getAttribute('aria-pressed')).toBe('false')
  })

  it('"Another one" shows a new joke from the selected category', () => {
    renderJokes()
    fireEvent.click(screen.getByRole('button', { name: jokeTypeLabels[JokeTypes.chuckNorris] }))
    const before = jokeText()
    fireEvent.click(screen.getByRole('button', { name: 'Another one' }))
    const after = jokeText()

    const chuckJokes = jokes.filter((j) => j.jokeType === JokeTypes.chuckNorris).map((j) => j.joke)
    expect(after).not.toBe(before)
    expect(chuckJokes).toContain(after)
  })

  // Glyphs are wider or narrower than real letters; swapping them in rewraps lines mid-decode.
  it('keeps the real joke text in place while glyphs cover it', () => {
    renderJokes()
    fireEvent.click(screen.getByRole('button', { name: 'Another one' }))
    const shown = document.querySelector('p[aria-hidden="true"]')!

    expect(shown.querySelectorAll('[data-glyph]').length).toBeGreaterThan(0)
    expect(shown.textContent).toBe(jokeText())
  })

  it('"Another one" slams on every press, restarting mid-slam', () => {
    renderJokes()
    const button = screen.getByRole('button', { name: 'Another one' })
    expect(button.hasAttribute('data-slam')).toBe(false)
    fireEvent.click(button)
    const first = button.getAttribute('data-slam')
    expect(first).not.toBeNull()
    fireEvent.click(button)
    expect(button.getAttribute('data-slam')).not.toBe(first)
    expect(button.getAttribute('data-slam')).not.toBeNull()
  })
})
