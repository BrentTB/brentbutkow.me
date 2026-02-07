import styles from '../TicTacToe.module.scss'

type Player = 'X' | 'O'

interface PlayerDesignProps {
  playerNames: Record<Player, string>
  playerSymbols: Record<Player, string>
  playerColors: Record<Player, string>
  symbolOptions: string[]
  colorOptions: string[]
  onNameChange: (player: Player, name: string) => void
  onSymbolChange: (player: Player, symbol: string) => void
  onColorChange: (player: Player, color: string) => void
}

function PlayerDesign({
  playerNames,
  playerSymbols,
  playerColors,
  symbolOptions,
  colorOptions,
  onNameChange,
  onSymbolChange,
  onColorChange,
}: PlayerDesignProps) {
  return (
    <div className={styles.controlPanel}>
      <div className={styles.controlSection}>
        <div className={styles.playerNameInput}>
          <label htmlFor="player1-name" className={styles.optionLabel}>
            Player 1 Name
          </label>
          <input
            id="player1-name"
            type="text"
            value={playerNames.X}
            onChange={(e) => onNameChange('X', e.target.value)}
            placeholder="Player 1"
            className={styles.nameInput}
          />
        </div>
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
                onClick={() => onSymbolChange('X', symbol)}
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
                onClick={() => onColorChange('X', color)}
                aria-label={`Set player 1 color ${color}`}
              />
            ))}
          </div>
        </div>
      </div>
      <div className={styles.controlSection}>
        <div className={styles.playerNameInput}>
          <label htmlFor="player2-name" className={styles.optionLabel}>
            Player 2 Name
          </label>
          <input
            id="player2-name"
            type="text"
            value={playerNames.O}
            onChange={(e) => onNameChange('O', e.target.value)}
            placeholder="Player 2"
            className={styles.nameInput}
          />
        </div>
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
                onClick={() => onSymbolChange('O', symbol)}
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
                onClick={() => onColorChange('O', color)}
                aria-label={`Set player 2 color ${color}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PlayerDesign
