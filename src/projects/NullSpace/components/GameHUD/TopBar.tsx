import { CURRENCY_NAME } from '../../data'
import { Icon, IconName } from '../Icon/Icon'
import { GamePhase } from '../../engine/types'
import { useGameUIState } from '../../useGameUIState'
import styles from './TopBar.module.scss'
import { heatColor } from '../../renderer/heat-color'

type TopBarProps = {
  isFullscreen: boolean
  gameSpeed: number
  onPause: () => void
  onToggleFullscreen: () => void
}

function getHpColor(ratio: number) {
  return ratio > 0.5 ? '#44bb44' : ratio > 0.25 ? '#ccaa22' : '#cc3333'
}

export function TopBar({ isFullscreen, gameSpeed, onPause, onToggleFullscreen }: TopBarProps) {
  const uiState = useGameUIState()
  const hpRatio = Math.max(0, uiState.shipHp / uiState.shipMaxHp)
  const hpColor = getHpColor(hpRatio)
  const shieldRatio = Math.max(0, uiState.shipShield / uiState.shipMaxShield)
  const shieldOnCooldown = uiState.shieldCooldownRemaining > 0
  const powerRatio = Math.max(0, uiState.power / uiState.maxPower)
  const heatRatio = Math.max(0, Math.min(1, uiState.engineHeat))
  const heatBarColor = heatColor(heatRatio, uiState.overheated)

  return (
    <div className={styles.topBar}>
      <div className={styles.bars}>
        <div className={styles.barRow}>
          <span className={styles.label}>SHD</span>
          <div className={styles.barOuter}>
            <div
              className={`${styles.barInner} ${shieldOnCooldown ? styles.barShieldCooldown : ''}`}
              style={{
                width: `${shieldRatio * 100}%`,
                backgroundColor: shieldOnCooldown ? '#335566' : '#6ae8f5',
              }}
            />
          </div>
          <span className={styles.barText}>
            {Math.ceil(uiState.shipShield)}/{uiState.shipMaxShield}
          </span>
        </div>
        <div className={styles.barRow}>
          <span className={styles.label}>HP</span>
          <div className={styles.barOuter}>
            <div
              className={styles.barInner}
              data-testid="hpBar"
              style={{ width: `${hpRatio * 100}%`, backgroundColor: hpColor }}
            />
          </div>
          <span className={styles.barText}>
            {Math.ceil(uiState.shipHp)}/{uiState.shipMaxHp}
          </span>
        </div>
        <div className={styles.barRow}>
          <span className={styles.label}>PWR</span>
          <div className={styles.barOuter}>
            <div
              className={styles.barInner}
              style={{ width: `${powerRatio * 100}%`, backgroundColor: '#5588dd' }}
            />
          </div>
          <span className={styles.barText}>
            {Math.floor(uiState.power)}/{uiState.maxPower}
          </span>
        </div>
        <div className={styles.barRow}>
          <span className={styles.label}>HEAT</span>
          <div className={styles.barOuter}>
            <div
              className={styles.barInner}
              data-testid="heatBar"
              // Heat changes every frame (continuous decay + flick jumps), so the
              // shared 0.15s width transition perpetually re-targets and never
              // settles — on mobile the bar reads empty until updates stop (pause).
              // Track it live; the other bars keep the smooth transition.
              style={{
                width: `${heatRatio * 100}%`,
                backgroundColor: heatBarColor,
                transition: 'none',
              }}
            />
          </div>
          <span className={styles.barText}>
            {uiState.overheated ? 'OVERHEAT' : `${Math.round(heatRatio * 100)}%`}
          </span>
        </div>
      </div>
      <div className={styles.info}>
        <span className={styles.score}>Score: {uiState.score}</span>
        <span className={styles.currency}>
          {CURRENCY_NAME}: {uiState.currency}
        </span>
        {gameSpeed !== 1 && <span className={styles.speedBadge}>{gameSpeed}×</span>}
        <button
          type="button"
          className={styles.iconBtn}
          onClick={onToggleFullscreen}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          <Icon name={isFullscreen ? IconName.exitFullscreen : IconName.fullscreen} />
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={onPause}
          disabled={uiState.phase !== GamePhase.playing || uiState.tutorial !== null}
          aria-label="Pause game"
        >
          <Icon name={IconName.pause} />
        </button>
      </div>
    </div>
  )
}
