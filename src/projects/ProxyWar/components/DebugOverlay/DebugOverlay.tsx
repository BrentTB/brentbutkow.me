// Dev-only diagnostics: the numbers behind the current tick (state + the intents that drove it)
// plus a toggle for the canvas aim/velocity vectors. Gated behind VITE_PROXY_WAR_DEV_MODE.

import type { SanitizedIntents } from '../../engine/intents'
import type { ArenaState } from '../../engine/types'
import styles from './DebugOverlay.module.scss'

type DebugOverlayProps = {
  state: ArenaState
  intents: SanitizedIntents[] | null
  botNames: [string, string]
  vectors: boolean
  onToggleVectors: () => void
}

const fmt = (v: number) => v.toFixed(2)

export function DebugOverlay({
  state,
  intents,
  botNames,
  vectors,
  onToggleVectors,
}: DebugOverlayProps) {
  return (
    <div className={styles.debug}>
      <div className={styles.header}>
        <h3 className={styles.heading}>Debug</h3>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={vectors}
          onClick={onToggleVectors}
        >
          aim + velocity vectors
        </button>
      </div>
      <div className={styles.columns}>
        {state.bots.map((bot) => {
          const botIntents = intents?.[bot.id] ?? null
          return (
            <dl key={bot.id} className={styles.column}>
              <dt className={bot.id === 0 ? styles.botA : styles.botB}>{botNames[bot.id]}</dt>
              <dd>
                pos {fmt(bot.x)}, {fmt(bot.y)} · hdg {fmt(bot.heading)}
              </dd>
              <dd>
                energy {fmt(bot.energy)} · heat {fmt(bot.gunHeat)} · speed {fmt(bot.speed)}
              </dd>
              <dd>
                dashCd {fmt(bot.dashCooldown)} · mineCd {fmt(bot.mineCooldown)}
              </dd>
              {botIntents && (
                <dd>
                  intents thr {fmt(botIntents.throttle)} · turn {fmt(botIntents.turn)} · gun{' '}
                  {fmt(botIntents.gunTurn)} · fire {fmt(botIntents.fire)} · dash {botIntents.dash} ·
                  mine {botIntents.dropMine}
                </dd>
              )}
            </dl>
          )
        })}
      </div>
    </div>
  )
}
