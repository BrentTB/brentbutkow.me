import { CSSProperties, useEffect } from 'react'
import { cheats } from '../../cheats/cheat-codes'
import {
  clearNotice,
  FULL_STAT,
  hideHud,
  INITIAL_CHEAT_STATE,
  isCheatSwitchedOff,
  loseStar,
  MAX_STARS,
} from '../../cheats/cheat-state'
import { updateCheatState, useCheatState } from '../../cheats/cheat-store'
import { useCheatCodes } from '../../cheats/useCheatCodes'
import { useFunMode } from '../../contexts/useFunMode'
import { useCountUp } from '../../cheats/useCountUp'
import styles from './CheatHud.module.scss'

export const NOTICE_MS = 3000
const NOTICE_EXIT_MS = 300
export const STAR_MS = 5000
export const HUD_MS = 8000

/** Stars at which a second searchlight joins the first. */
export const SECOND_LIGHT_STARS = 4

const MONEY_DIGITS = 8

const STAR_POINTS = '12,2 15,9 22.5,9.5 16.8,14.4 18.6,21.8 12,17.8 5.4,21.8 7.2,14.4 1.5,9.5 9,9'

const HEART_PATH =
  'M12 21.5 3.2 12.7a5.6 5.6 0 0 1 0-8 5.6 5.6 0 0 1 8 0l.8.8.8-.8a5.6 5.6 0 0 1 8 0 5.6 5.6 0 0 1 0 8Z'
const SHIELD_PATH = 'M12 1.8 21 5v6.6c0 5-3.6 8.7-9 10.6-5.4-1.9-9-5.6-9-10.6V5Z'

type StatProps = {
  value: number
  /** Where the bar starts filling from when the HUD first appears. */
  from: number
  className: string
  path: string
}

function Money({ amount }: { amount: number }) {
  const shown = useCountUp(amount)
  return <span className={styles.money}>${String(shown).padStart(MONEY_DIGITS, '0')}</span>
}

function Stat({ value, from, className, path }: StatProps) {
  const shown = useCountUp(value, from)
  return (
    <span className={`${styles.stat} ${className}`}>
      <svg viewBox="0 0 24 24" className={styles.statIcon}>
        <path d={path} />
      </svg>
      <span className={styles.bar}>
        <span className={styles.fill} style={{ transform: `scaleX(${shown / FULL_STAT})` }} />
      </span>
    </span>
  )
}

/** The code, punched in one key at a time. */
function Keycaps({ code }: { code: string }) {
  return (
    <span className={styles.keys} aria-hidden="true">
      {[...code].map((letter, index) => (
        <kbd key={index} className={styles.key} style={{ '--index': index } as CSSProperties}>
          {letter}
        </kbd>
      ))}
    </span>
  )
}

/** Stars fill from the right. The leftmost lit one blinks, as it's the next to go. */
function Stars({ count }: { count: number }) {
  const firstLit = MAX_STARS - count
  return (
    <span className={styles.stars}>
      {Array.from({ length: MAX_STARS }, (_, index) => (
        <svg key={index} viewBox="0 0 24 24" className={styles.star}>
          <polygon points={STAR_POINTS} />
          {index >= firstLit && (
            <polygon
              points={STAR_POINTS}
              className={`${styles.lit} ${index === firstLit ? styles.leaving : ''}`}
            />
          )}
        </svg>
      ))}
    </span>
  )
}

/**
 * Listens for cheat codes and shows what they do: the popup, the GTA-style HUD and the police lights,
 * joined by a searchlight in Fun mode.
 */
export function CheatHud() {
  useCheatCodes()
  const { isFunMode } = useFunMode()
  const state = useCheatState()
  const { health, armour, money, stars, hudVisible, notice, activations } = state
  const switchedOff = notice !== null && isCheatSwitchedOff(state, notice)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => updateCheatState(clearNotice), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice, activations])

  // The wanted level cools off a star at a time, and only then does the HUD leave.
  useEffect(() => {
    if (!hudVisible) return
    const timer =
      stars > 0
        ? setTimeout(() => updateCheatState(loseStar), STAR_MS)
        : setTimeout(() => updateCheatState(hideHud), HUD_MS)
    return () => clearTimeout(timer)
  }, [hudVisible, stars, activations])

  const heat = { '--heat': stars / MAX_STARS } as CSSProperties

  // The live region is always mounted, so screen readers hear the first cheat too.
  return (
    <>
      <div className={styles.noticeRegion} role="status">
        {notice && (
          <div
            key={activations}
            className={styles.notice}
            style={{ '--leave-at': `${NOTICE_MS - NOTICE_EXIT_MS}ms` } as CSSProperties}
          >
            <p className={`${styles.title} ${switchedOff ? styles.longTitle : ''}`}>
              {switchedOff ? 'Cheat deactivated' : 'Cheat activated'}
            </p>
            <Keycaps code={cheats[notice].code} />
            <p className={styles.srOnly}>{`${cheats[notice].code}: ${cheats[notice].effect}`}</p>
          </div>
        )}
      </div>
      {activations > 0 && (
        <div aria-hidden="true">
          {isFunMode && (
            <div className={`${styles.search} ${stars > 0 ? styles.searching : ''}`} style={heat}>
              <span className={styles.spot} />
              {stars >= SECOND_LIGHT_STARS && <span className={styles.spot} />}
            </div>
          )}
          <div className={`${styles.lights} ${stars > 0 ? styles.flashing : ''}`} style={heat} />
          <div className={`${styles.hud} ${hudVisible ? styles.visible : ''}`}>
            <span className={styles.stats}>
              <Stat
                value={armour}
                from={INITIAL_CHEAT_STATE.armour}
                className={styles.armour}
                path={SHIELD_PATH}
              />
              <Stat
                value={health}
                from={INITIAL_CHEAT_STATE.health}
                className={styles.health}
                path={HEART_PATH}
              />
            </span>
            <Money amount={money} />
            {stars > 0 && <Stars count={stars} />}
          </div>
        </div>
      )}
    </>
  )
}
