import { useEffect, useMemo, useState } from 'react'
import styles from './TicTacToeBoard.module.scss'
import type { DifficultyType, GameModeType, StarterType } from './GameModeSelector'

const BOARD_SIZE = 4

export type Player = 'X' | 'O'
type Cell = Player | null
type Board = Cell[][][]

type Vec3 = { x: number; y: number; z: number }
type WinLine = { start: Vec3; end: Vec3 } | null

const createEmptyBoard = (): Board =>
  Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null))
  )

interface TicTacToeBoardProps {
  playerNames: Record<Player, string>
  playerSymbols: Record<Player, string>
  playerColors: Record<Player, string>
  gameConfig: {
    mode: GameModeType
    difficulty?: DifficultyType
    starter?: StarterType
  } | null
}

function TicTacToeBoard({
  playerNames,
  playerSymbols,
  playerColors,
  gameConfig,
}: TicTacToeBoardProps) {
  const [board, setBoard] = useState<Board>(() => createEmptyBoard())
  const [currentPlayer, setCurrentPlayer] = useState<Player>('X')
  const [winLine, setWinLine] = useState<WinLine>(null)

  const gridIndices = useMemo(() => Array.from({ length: BOARD_SIZE }, (_, i) => i), [])

  useEffect(() => {
    if (!gameConfig) return
    setBoard(createEmptyBoard())
    setCurrentPlayer('X')
    setWinLine(null)
  }, [gameConfig])

  const handleCellClick = (z: number, y: number, x: number) => {
    if (board[z][y][x] || winLine) return

    const nextBoard = board.map((layer, layerIndex) =>
      layer.map((row, rowIndex) =>
        row.map((cell, colIndex) => {
          if (layerIndex === z && rowIndex === y && colIndex === x) return currentPlayer
          return cell
        })
      )
    )

    setBoard(nextBoard)

    // TODO: implement 3D win detection and set win line here
    // const detectedWin = checkForWin(nextBoard)
    // setWinLine(detectedWin)

    setCurrentPlayer((prev) => (prev === 'X' ? 'O' : 'X'))
  }

  const renderWinLineForLayer = (z: number) => {
    if (!winLine || winLine.start.z !== z || winLine.end.z !== z) return null

    const { start, end } = winLine
    const toCellCenter = (value: number) => value + 0.5

    return (
      <svg className={styles.winLine} viewBox="0 0 4 4" aria-hidden>
        <line
          x1={toCellCenter(start.x)}
          y1={toCellCenter(start.y)}
          x2={toCellCenter(end.x)}
          y2={toCellCenter(end.y)}
        />
      </svg>
    )
  }

  return (
    <>
      <div className={styles.statusRow}>
        <span className={styles.statusLabel}>{playerNames[currentPlayer]}'s turn -</span>
        <span className={styles.statusValue} style={{ color: playerColors[currentPlayer] }}>
          {playerSymbols[currentPlayer]}
        </span>
      </div>
      <div className={styles.boardRow}>
        {gridIndices.map((z) => (
          <div key={`layer-${z}`} className={styles.layer}>
            <div className={styles.gridWrapper}>
              <div className={styles.grid}>
                {gridIndices.map((y) =>
                  gridIndices.map((x) => {
                    const cellValue = board[z][y][x]
                    return (
                      <button
                        key={`cell-${z}-${y}-${x}`}
                        type="button"
                        className={`${styles.cell} ${!cellValue ? styles.open : ''}`}
                        onClick={() => handleCellClick(z, y, x)}
                        aria-label={`Place ${currentPlayer} at layer ${z + 1}, row ${y + 1}, column ${x + 1}`}
                        style={{ color: cellValue ? playerColors[cellValue] : undefined }}
                      >
                        {cellValue ? playerSymbols[cellValue] : ''}
                      </button>
                    )
                  })
                )}
              </div>
              {renderWinLineForLayer(z)}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

export default TicTacToeBoard
