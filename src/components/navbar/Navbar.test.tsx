import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import { ReactNode } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { Navbar } from './Navbar'
import { routePaths } from '../../routes/routes.paths'
import styles from './Navbar.module.scss'
import { FunModeContext } from '../../contexts/useFunMode'

function renderNavbar(outside?: ReactNode) {
  return render(
    <MemoryRouter initialEntries={[routePaths.home]}>
      <FunModeContext.Provider value={{ isFunMode: false, setIsFunMode: () => {} }}>
        <Navbar />
        {outside}
      </FunModeContext.Provider>
    </MemoryRouter>
  )
}

describe('Navbar mobile menu — no close animation before first open', () => {
  afterEach(cleanup)

  it('keeps menu transitions off on load, enabling them only once the menu is opened', () => {
    renderNavbar()
    const header = screen.getByRole('banner')
    expect(header.classList.contains(styles.menuAnimated)).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(header.classList.contains(styles.menuAnimated)).toBe(true)

    // Closing keeps them on so the reverse stagger plays.
    fireEvent.click(screen.getByRole('button', { name: 'Close menu' }))
    expect(header.classList.contains(styles.menuAnimated)).toBe(true)
  })
})

describe('Navbar mobile menu — closes when a link outside it is followed', () => {
  afterEach(cleanup)

  it.each([
    ['another page', routePaths.achievements],
    ['the current page', routePaths.home],
  ])('closes for a link to %s', (_, to) => {
    renderNavbar(<Link to={to}>popup</Link>)
    fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('button', { name: 'Close menu' })).toBeTruthy()

    fireEvent.click(screen.getByRole('link', { name: 'popup' }))
    expect(screen.getByRole('button', { name: 'Open menu' })).toBeTruthy()
  })
})
