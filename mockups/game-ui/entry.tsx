import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import '../../src/index.scss'
import { FunModeProvider } from '../../src/contexts/FunModeProvider'
import { Navbar } from '../../src/components/navbar/Navbar'
import { Mockup } from './Mockup'
import appStyles from '../../src/App.module.scss'

const params = new URLSearchParams(window.location.search)
const game = params.get('game') === 'ttt' ? 'ttt' : 'othello'
const path = game === 'ttt' ? '/fun-stuff/games/4x4x4-tic-tac-toe' : '/fun-stuff/games/othello'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MemoryRouter initialEntries={[path]}>
      <FunModeProvider>
        <div className={appStyles.shell}>
          <Navbar />
          <Mockup game={game} />
        </div>
      </FunModeProvider>
    </MemoryRouter>
  </StrictMode>
)
