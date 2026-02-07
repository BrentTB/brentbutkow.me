import { useMemo, useState } from 'react'
import PageHeader from '../../../../components/PageFormatting/PageHeader'
import PageLayout from '../../../../components/PageFormatting/PageLayout'
import styles from './TicTacToe.module.scss'
import TicTacToeInstructions from './components/TicTacToeInstructions'
import GameModeSelector, {
  type GameModeType,
  type DifficultyType,
  type StarterType,
} from './components/GameModeSelector'
import PlayerDesign from './components/PlayerDesign'
import TicTacToeBoard, { type Player } from './components/TicTacToeBoard'

function TicTacToe() {
  const [playerSymbols, setPlayerSymbols] = useState<Record<Player, string>>({
    X: 'X',
    O: 'O',
  })
  const [playerColors, setPlayerColors] = useState<Record<Player, string>>({
    X: '#ffd166',
    O: '#4dabf7',
  })
  const [playerNames, setPlayerNames] = useState<Record<Player, string>>({
    X: 'Player 1',
    O: 'Player 2',
  })
  const [gameConfig, setGameConfig] = useState<{
    mode: GameModeType
    difficulty?: DifficultyType
    starter?: StarterType
  } | null>(null)

  const symbolOptions = useMemo(() => ['X', 'O', '△', '○', '◆', '■'], [])
  const colorOptions = useMemo(() => ['#ffd166', '#4dabf7', '#ff6b6b', '#7bed9f', '#c77dff'], [])

  const handleGameStart = (config: {
    mode: GameModeType
    difficulty?: DifficultyType
    starter?: StarterType
  }) => {
    setGameConfig(config)
  }
  return (
    <PageLayout>
      <PageHeader title="3D Tic Tac Toe" />
      <div className={styles.container}>
        <p>4x4x4 Tic Tac Toe (also called 3D Tic Tac Toe) — get 4 in a row in any direction.</p>
        <TicTacToeInstructions />
        <div className={styles.controlsRow}>
          <PlayerDesign
            playerNames={playerNames}
            playerSymbols={playerSymbols}
            playerColors={playerColors}
            symbolOptions={symbolOptions}
            colorOptions={colorOptions}
            onNameChange={(player, name) => setPlayerNames((prev) => ({ ...prev, [player]: name }))}
            onSymbolChange={(player, symbol) =>
              setPlayerSymbols((prev) => ({ ...prev, [player]: symbol }))
            }
            onColorChange={(player, color) =>
              setPlayerColors((prev) => ({ ...prev, [player]: color }))
            }
          />
          <GameModeSelector onGameStart={handleGameStart} />
        </div>
        <TicTacToeBoard
          playerNames={playerNames}
          playerSymbols={playerSymbols}
          playerColors={playerColors}
          gameConfig={gameConfig}
        />
      </div>
    </PageLayout>
  )
}

export default TicTacToe
