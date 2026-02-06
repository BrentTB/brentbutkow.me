import { useMemo, useState } from 'react'
import PageHeader from '../../../../components/PageFormatting/PageHeader'
import PageLayout from '../../../../components/PageFormatting/PageLayout'
import ToggleableSection from '../../../../components/ToggleableSection/ToggleableSection'
import styles from './TicTacToe.module.scss'

const BOARD_SIZE = 4

type Player = 'X' | 'O'
type Cell = Player | null
type Board = Cell[][][]

type Vec3 = { x: number; y: number; z: number }
type WinLine = { start: Vec3; end: Vec3 } | null

const createEmptyBoard = (): Board =>
  Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => Array.from({ length: BOARD_SIZE }, () => null))
  )

function TicTacToe() {
  const [board, setBoard] = useState<Board>(() => createEmptyBoard())
  const [currentPlayer, setCurrentPlayer] = useState<Player>('X')
  const [winLine, setWinLine] = useState<WinLine>(null)
  const [playerSymbols, setPlayerSymbols] = useState<Record<Player, string>>({
    X: 'X',
    O: 'O',
  })
  const [playerColors, setPlayerColors] = useState<Record<Player, string>>({
    X: '#ffd166',
    O: '#4dabf7',
  })
  const [gameMode, setGameMode] = useState<'two-player' | 'easy' | 'medium' | 'hard'>('two-player')

  const gridIndices = useMemo(() => Array.from({ length: BOARD_SIZE }, (_, i) => i), [])
  const symbolOptions = useMemo(() => ['X', 'O', '△', '○', '◆', '■'], [])
  const colorOptions = useMemo(() => ['#ffd166', '#4dabf7', '#ff6b6b', '#7bed9f', '#c77dff'], [])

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
    setWinLine(null) // should be deleted when the setWinLine is properly implemented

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
    <PageLayout>
      <PageHeader title="3D Tic Tac Toe" />
      <div className={styles.container}>
        <p>4x4x4 Tic Tac Toe (also called 3D Tic Tac Toe) — get 4 in a row in any direction.</p>
        <div className={styles.gameLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.sidebarSection}>
              <h3 className={styles.sidebarTitle}>Player 1</h3>
              <div className={styles.optionGroup}>
                <span className={styles.optionLabel}>Symbol</span>
                <div className={styles.optionsGrid}>
                  {symbolOptions.map((symbol) => (
                    <button
                      key={`p1-symbol-${symbol}`}
                      type="button"
                      className={`${styles.optionButton} ${
                        playerSymbols.X === symbol ? styles.optionButtonActive : ''
                      }`}
                      onClick={() => setPlayerSymbols((prev) => ({ ...prev, X: symbol }))}
                    >
                      {symbol}
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.optionGroup}>
                <span className={styles.optionLabel}>Color</span>
                <div className={styles.optionsGrid}>
                  {colorOptions.map((color) => (
                    <button
                      key={`p1-color-${color}`}
                      type="button"
                      className={`${styles.colorButton} ${
                        playerColors.X === color ? styles.optionButtonActive : ''
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setPlayerColors((prev) => ({ ...prev, X: color }))}
                      aria-label={`Set player 1 color ${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className={styles.sidebarSection}>
              <h3 className={styles.sidebarTitle}>Player 2</h3>
              <div className={styles.optionGroup}>
                <span className={styles.optionLabel}>Symbol</span>
                <div className={styles.optionsGrid}>
                  {symbolOptions.map((symbol) => (
                    <button
                      key={`p2-symbol-${symbol}`}
                      type="button"
                      className={`${styles.optionButton} ${
                        playerSymbols.O === symbol ? styles.optionButtonActive : ''
                      }`}
                      onClick={() => setPlayerSymbols((prev) => ({ ...prev, O: symbol }))}
                    >
                      {symbol}
                    </button>
                  ))}
                </div>
              </div>
              <div className={styles.optionGroup}>
                <span className={styles.optionLabel}>Color</span>
                <div className={styles.optionsGrid}>
                  {colorOptions.map((color) => (
                    <button
                      key={`p2-color-${color}`}
                      type="button"
                      className={`${styles.colorButton} ${
                        playerColors.O === color ? styles.optionButtonActive : ''
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setPlayerColors((prev) => ({ ...prev, O: color }))}
                      aria-label={`Set player 2 color ${color}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </aside>

          <div className={styles.centerColumn}>
            <div className={styles.statusRow}>
              <span className={styles.statusLabel}>Current turn:</span>
              <span className={styles.statusValue} style={{ color: playerColors[currentPlayer] }}>
                {playerSymbols[currentPlayer]}
              </span>
            </div>
            <div className={styles.board}>
              {gridIndices.map((z) => (
                <div key={`layer-${z}`} className={styles.layer}>
                  <div className={styles.layerHeader}>Layer {z + 1}</div>
                  <div className={styles.gridWrapper}>
                    <div className={styles.grid}>
                      {gridIndices.map((y) =>
                        gridIndices.map((x) => {
                          const cellValue = board[z][y][x]
                          return (
                            <button
                              key={`cell-${z}-${y}-${x}`}
                              type="button"
                              className={styles.cell}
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
          </div>

          <aside className={styles.sidebar}>
            <div className={styles.sidebarSection}>
              <h3 className={styles.sidebarTitle}>Game Mode</h3>
              <div className={styles.modeButtons}>
                <button
                  type="button"
                  className={`${styles.modeButton} ${
                    gameMode === 'two-player' ? styles.optionButtonActive : ''
                  }`}
                  onClick={() => setGameMode('two-player')}
                >
                  2 Player
                </button>
                <button
                  type="button"
                  className={`${styles.modeButton} ${
                    gameMode === 'easy' ? styles.optionButtonActive : ''
                  }`}
                  onClick={() => setGameMode('easy')}
                >
                  1 Player • Easy
                </button>
                <button
                  type="button"
                  className={`${styles.modeButton} ${
                    gameMode === 'medium' ? styles.optionButtonActive : ''
                  }`}
                  onClick={() => setGameMode('medium')}
                >
                  1 Player • Medium
                </button>
                <button
                  type="button"
                  className={`${styles.modeButton} ${
                    gameMode === 'hard' ? styles.optionButtonActive : ''
                  }`}
                  onClick={() => setGameMode('hard')}
                >
                  1 Player • Hard
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
      <ToggleableSection title="Game Instructions & Details">
        <p>
          This is a 4x4x4 (3D) version of tic tac toe. Take turns placing a mark and try to get 4 in
          a row in any direction: rows, columns, verticals, or diagonals across the cube.
        </p>
        <p>
          This section will hold the full game rules, controls, and strategy notes once the game is
          implemented.
        </p>
      </ToggleableSection>
    </PageLayout>
  )
}

export default TicTacToe
