import { useState } from 'react'
import { PageLayout } from '../../src/components/PageFormatting/PageLayout'
import { PageHeader } from '../../src/components/PageFormatting/PageHeader'
import { MockState, MockSwitcher, useNavHeight } from './parts'
import { OthelloStage } from './OthelloStage'
import { TicTacToeStage } from './TicTacToeStage'

export function Mockup({ game }: { game: 'othello' | 'ttt' }) {
  useNavHeight()
  const [state, setState] = useState<MockState>(MockState.playing)
  return (
    <>
      <PageLayout>
        {game === 'othello' ? (
          <>
            <PageHeader title="Othello">
              Trap a line of your opponent’s discs and they all flip to your colour. Most discs when
              the board fills wins.
            </PageHeader>
            <OthelloStage state={state} />
          </>
        ) : (
          <>
            <PageHeader title="4×4×4 Tic-Tac-Toe">
              Four in a row on a 4×4 board, except the board is a cube with four layers.
            </PageHeader>
            <TicTacToeStage state={state} />
          </>
        )}
      </PageLayout>
      <MockSwitcher game={game} state={state} onState={setState} />
    </>
  )
}
