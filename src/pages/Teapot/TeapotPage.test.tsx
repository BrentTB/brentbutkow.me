import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { routePaths } from '../../routes/routes.paths'
import { REPLIES } from './data'
import { TeapotPage } from './TeapotPage'
import styles from './TeapotPage.module.scss'

afterEach(cleanup)

const show = () =>
  render(
    <MemoryRouter initialEntries={[routePaths.coffee]}>
      <FunModeProvider>
        <TeapotPage />
      </FunModeProvider>
    </MemoryRouter>
  )

it('works through its replies, then starts again', () => {
  show()
  for (const reply of [...REPLIES, REPLIES[0]]) {
    expect(screen.getByText(reply)).toBeTruthy()
    fireEvent.click(screen.getByRole('button'))
  }
})

it('shakes its head at every request but the last, which it pours', () => {
  const { container } = show()
  const count = (name: string) => container.getElementsByClassName(name).length
  expect(count(styles.refuse) + count(styles.pour)).toBe(0)
  for (const reply of REPLIES.slice(1)) {
    fireEvent.click(screen.getByRole('button'))
    const givesIn = reply === REPLIES[REPLIES.length - 1]
    expect([count(styles.refuse), count(styles.pour)]).toEqual(givesIn ? [0, 1] : [1, 0])
  }
})
