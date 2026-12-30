import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, expect, it } from 'vitest'
import { FunModeProvider } from '../../contexts/FunModeProvider'
import { routePaths } from '../../routes/routes.paths'
import { REPLIES } from './data'
import { TeapotPage } from './TeapotPage'

afterEach(cleanup)

it('works through its replies, then starts again', () => {
  render(
    <MemoryRouter initialEntries={[routePaths.coffee]}>
      <FunModeProvider>
        <TeapotPage />
      </FunModeProvider>
    </MemoryRouter>
  )
  for (const reply of [...REPLIES, REPLIES[0]]) {
    expect(screen.getByText(reply)).toBeTruthy()
    fireEvent.click(screen.getByRole('button'))
  }
})
