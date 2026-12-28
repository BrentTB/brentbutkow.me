import { CSSProperties, useEffect, useRef } from 'react'
import { cheats } from '../../cheats/cheat-codes'
import {
  clearNotice,
  clearRefusal,
  FULL_STAT,
  hideHud,
  INITIAL_CHEAT_STATE,
  isCheatSwitchedOff,
  loseStar,
  MAX_STARS,
  stopCheats,
} from '../../cheats/cheat-state'
import { updateCheatState, useCheatState } from '../../cheats/cheat-store'
import { useCheatCodes } from '../../cheats/useCheatCodes'
import { useFunMode } from '../../contexts/useFunMode'
import { useCountUp } from '../../cheats/useCountUp'
import { CheatRefusal } from './CheatRefusal'
import { useSearchlights } from './useSearchlights'
import { useVisibleTop } from './useVisibleTop'
import styles from './CheatHud.module.scss'

export const NOTICE_MS = 3000
const NOTICE_EXIT_MS = 300
export const STAR_MS = 5000
export const HUD_MS = 8000

/** Stars that bring out the first searchlight. Fewer only get the red and blue lights. */
export const SEARCHLIGHT_STARS = 4
/** Each star from there on brings one more. */
const MAX_SEARCHLIGHTS = MAX_STARS - SEARCHLIGHT_STARS + 1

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
 * Listens for cheat codes and shows what they do: the popup, the GTA-style HUD, the police lights and
 * the searchlight. In Professional mode a code only gets a note.
 */
export function CheatHud() {
  useCheatCodes()
  useVisibleTop()
  const { isFunMode } = useFunMode()
  const state = useCheatState()
  const { health, armour, money, stars, hudVisible, notice, activations } = state
  const switchedOff = notice !== null && isCheatSwitchedOff(state, notice)

  // Nothing carries on into Professional mode, and the note has no place in Fun mode.
  useEffect(() => {
    updateCheatState(isFunMode ? clearRefusal : stopCheats)
  }, [isFunMode])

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

  const searchlights = stars - SEARCHLIGHT_STARS + 1
  const search = useRef<HTMLDivElement>(null)
  useSearchlights(search, searchlights)
  const heat = { '--heat': stars / MAX_STARS } as CSSProperties

  // The live region is always mounted, so screen readers hear the first cheat too.
  return (
    <>
      <CheatRefusal />
      <div className={styles.noticeRegion} role="status">
        {notice && (
          <div
            key={activations}
            className={`${styles.notice} ${switchedOff ? styles.switchedOff : ''}`}
            style={{ '--leave-at': `${NOTICE_MS - NOTICE_EXIT_MS}ms` } as CSSProperties}
          >
            <p className={styles.title}>{switchedOff ? 'Cheat deactivated' : 'Cheat activated'}</p>
            <Keycaps code={cheats[notice].code} />
            <p className={styles.srOnly}>{`${cheats[notice].code}: ${cheats[notice].effect}`}</p>
          </div>
        )}
      </div>
      {activations > 0 && (
        <div aria-hidden="true">
          <div
            ref={search}
            className={`${styles.search} ${stars >= SEARCHLIGHT_STARS ? styles.searching : ''}`}
            style={heat}
          >
            {Array.from({ length: MAX_SEARCHLIGHTS }, (_, index) => (
              <span key={index} className={styles.route}>
                <span className={`${styles.spot} ${index < searchlights ? styles.lightOn : ''}`} />
              </span>
            ))}
          </div>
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
