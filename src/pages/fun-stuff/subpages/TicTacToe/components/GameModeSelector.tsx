import { useState } from 'react'
import styles from '../TicTacToe.module.scss'

export type GameModeType = 'two-player' | 'one-player'
export type DifficultyType = 'easy' | 'medium' | 'hard'
export type StarterType = 'player' | 'ai'

interface GameModeSelectorProps {
  onGameStart: (config: {
    mode: GameModeType
    difficulty?: DifficultyType
    starter?: StarterType
  }) => void
}

function GameModeSelector({ onGameStart }: GameModeSelectorProps) {
  const [gameMode, setGameMode] = useState<GameModeType | null>(null)
  const [difficulty, setDifficulty] = useState<DifficultyType>('medium')
  const [starter, setStarter] = useState<StarterType>('player')

  const handleGameStart = () => {
    if (!gameMode) return
    onGameStart({
      mode: gameMode,
      ...(gameMode === 'one-player' && { difficulty, starter }),
    })
  }

  return (
    <div className={styles.controlPanel}>
      <h3 className={styles.controlTitle}>Game Mode</h3>

      <div className={styles.modeButtons}>
        <button
          type="button"
          className={`${styles.modeButton} ${gameMode === 'one-player' ? styles.optionButtonActive : ''}`}
          onClick={() => setGameMode('one-player')}
        >
          1 Player
        </button>
        <button
          type="button"
          className={`${styles.modeButton} ${gameMode === 'two-player' ? styles.optionButtonActive : ''}`}
          onClick={() => setGameMode('two-player')}
        >
          2 Player
        </button>
      </div>

      {gameMode === 'one-player' && (
        <>
          <div className={styles.optionGroup}>
            <span className={styles.optionLabel}>Who Starts</span>
            <div className={styles.modeButtons}>
              <button
                type="button"
                className={`${styles.modeButton} ${starter === 'player' ? styles.optionButtonActive : ''}`}
                onClick={() => setStarter('player')}
              >
                You
              </button>
              <button
                type="button"
                className={`${styles.modeButton} ${starter === 'ai' ? styles.optionButtonActive : ''}`}
                onClick={() => setStarter('ai')}
              >
                AI
              </button>
            </div>
          </div>

          <div className={styles.optionGroup}>
            <span className={styles.optionLabel}>Difficulty</span>
            <div className={styles.modeButtons}>
              <button
                type="button"
                className={`${styles.modeButton} ${difficulty === 'easy' ? styles.optionButtonActive : ''}`}
                onClick={() => setDifficulty('easy')}
              >
                Easy
              </button>
              <button
                type="button"
                className={`${styles.modeButton} ${difficulty === 'medium' ? styles.optionButtonActive : ''}`}
                onClick={() => setDifficulty('medium')}
              >
                Medium
              </button>
              <button
                type="button"
                className={`${styles.modeButton} ${difficulty === 'hard' ? styles.optionButtonActive : ''}`}
                onClick={() => setDifficulty('hard')}
              >
                Hard
              </button>
            </div>
          </div>
        </>
      )}

      <button
        type="button"
        className={styles.startButton}
        onClick={handleGameStart}
        disabled={!gameMode}
      >
        Start Game
      </button>
    </div>
  )
}

export default GameModeSelector
