import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Navbar } from './Navbar'
import styles from './Navbar.module.scss'
import { FunModeContext } from '../../contexts/useFunMode'
import { routes } from '../../routes/routes.config'

function renderNavbar(isFunMode = false) {
  return render(
    <MemoryRouter>
      <FunModeContext.Provider value={{ isFunMode, setIsFunMode: () => {} }}>
        <Navbar />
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

describe('Navbar labels — Fun mode swaps in funLabel', () => {
  afterEach(cleanup)
  const funRoutes = routes.filter((route) => route.funLabel && !route.dontShowInNavbar)

  it('has routes with a Fun-mode label to test', () => {
    expect(funRoutes.length).toBeGreaterThan(0)
  })

  it('shows the professional label in Professional mode', () => {
    renderNavbar(false)
    for (const route of funRoutes) {
      expect(screen.getByRole('link', { name: route.label })).toBeTruthy()
      expect(screen.queryByRole('link', { name: route.funLabel })).toBeNull()
    }
  })

  it('shows the Fun label in Fun mode, linking to the same path', () => {
    renderNavbar(true)
    for (const route of funRoutes) {
      const link = screen.getByRole('link', { name: route.funLabel })
      expect(link.getAttribute('href')).toBe(route.path)
      expect(screen.queryByRole('link', { name: route.label })).toBeNull()
    }
  })

  it.each([false, true])(
    'keeps both labels in the link (one hidden) so its width never changes, fun=%s',
    (isFunMode) => {
      renderNavbar(isFunMode)
      for (const route of funRoutes) {
        const link = screen.getByRole('link', { name: isFunMode ? route.funLabel : route.label })
        const hidden = link.querySelector('[aria-hidden="true"]')
        expect(link.textContent).toBe(`${route.label}${route.funLabel}`)
        expect(hidden?.textContent).toBe(isFunMode ? route.label : route.funLabel)
      }
    }
  )
})
