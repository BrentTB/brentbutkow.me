import { ABILITY_LIST, AbilityActivation } from '../../engine/abilities'
import { SPACE_METAL_ABILITIES } from '../../engine/spaceMetalAbilities'
import sharedStyles from '../OverlayShared.module.scss'
import styles from './HelpScreen.module.scss'

// Names of the channelled (hold-to-cast) abilities, derived from the registry
// so the help text never drifts when a hold ability is added or renamed.
const holdAbilityNames = ABILITY_LIST.filter((a) => a.activation === AbilityActivation.hold)
  .map((a) => a.meta.label)
  .join(', ')

type HelpScreenProps = {
  onClose: () => void
  onReplayTutorial: () => void
}

export function HelpScreen({ onClose, onReplayTutorial }: HelpScreenProps) {
  return (
    <div className={styles.help}>
      <h2 className={sharedStyles.title}>How to play</h2>

      <section className={styles.section}>
        <h3 className={styles.heading}>Gameplay</h3>
        <p>
          You are a cosmic guardian watching over a lone ship as it crosses one hostile sector after
          another. The ship has no guns and goes nowhere on its own — it holds position until you
          draw it a course. Clear every wave to open the portal, then warp to the next sector, and
          use your abilities to blast enemies before they reach the hull.
        </p>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Controls</h3>
        <ul className={styles.list}>
          <li>
            <kbd>Drag</kbd> from the ship to draw a course, then let go — it flies the line you drew
            and waits at the end. Distance builds engine heat; at full heat the drive crawls until
            it cools.
          </li>
          <li>
            <kbd>Click</kbd> anywhere in space to cast the selected ability at that spot.
          </li>
          <li>
            <kbd>Hold</kbd> click for channelled abilities ({holdAbilityNames}).
          </li>
          <li>
            <kbd>1</kbd>&nbsp;<kbd>2</kbd>&nbsp;<kbd>3</kbd>&nbsp;… switch ability. Slots fill in
            the order you unlock things.
          </li>
          <li>
            <kbd>P</kbd> pause / resume.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Space metal abilities</h3>
        <p>Some enemies drop ⬢ space metal. Use it for emergency moves:</p>
        <ul className={styles.list}>
          {SPACE_METAL_ABILITIES.map((a) => (
            <li key={a.kind}>
              <kbd>{a.hotkey}</kbd> {a.meta.label} costs ⬢ {a.cost}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h3 className={styles.heading}>Progression</h3>
        <p>
          Kill enemies to earn ✦ Stardust. Every 3 waves opens the upgrade shop: buy ability
          upgrades, ship stats, or unlock a new power to keep the ship alive.
        </p>
      </section>

      <button className={sharedStyles.secondaryBtn} onClick={onReplayTutorial}>
        Replay Tutorial
      </button>
      <button className={sharedStyles.primaryBtn} onClick={onClose}>
        Back
      </button>
    </div>
  )
}
