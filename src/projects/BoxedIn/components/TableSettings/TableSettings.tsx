import { ComputerTag } from '../../../../components/gameStage/ComputerTag'
import { Pills } from '../../../../components/gameStage/Pills'
import { Field, SettingsSheet, SheetSection } from '../../../../components/gameStage/SettingsSheet'
import { stageCopy } from '../../../../components/gameStage/stage-copy'
import { Select } from '../../../../components/inputs/Select'
import {
  BOT_BLURBS,
  COLOUR_NAMES,
  DIFFICULTY_BLURBS,
  DIFFICULTY_LABELS,
  PEOPLE_LABELS,
  PEOPLE_OPTIONS,
  SITTER_LABELS,
  gameCopy,
} from '../../data'
import { Difficulty, Personality } from '../../engine/bots'
import { Seating, Sitter, countPeople, isBot, withPeople, withSitter } from '../../seating'
import { ColourMark } from '../ColourMark/ColourMark'
import styles from './TableSettings.module.scss'

const SITTERS = Object.values(Sitter)
const DIFFICULTIES = Object.values(Difficulty)
const PERSONALITIES = Object.values(Personality)

interface TableSettingsProps {
  open: boolean
  onClose: () => void
  /** A game is under way, so the sheet says which changes end it. */
  started: boolean
  seating: Seating
  onSeating: (seating: Seating) => void
  difficulty: Difficulty
  onDifficulty: (difficulty: Difficulty) => void
}

/** The settings sheet: who sits where, and how good the bots are. */
export function TableSettings({
  open,
  onClose,
  started,
  seating,
  onSeating,
  difficulty,
  onDifficulty,
}: TableSettingsProps) {
  const people = countPeople(seating)
  const bots = seating.length - people

  const changeSitter = (seat: number, value: string) => {
    const sitter = SITTERS.find((option) => option === value)
    if (sitter !== undefined && sitter !== seating[seat]) {
      onSeating(withSitter(seating, seat, sitter))
    }
  }

  return (
    <SettingsSheet
      open={open}
      onClose={onClose}
      footnote={started ? gameCopy.restartNote : undefined}
    >
      <SheetSection title={stageCopy.playersTitle}>
        <Field label={gameCopy.peopleLabel} marked={started} hint={gameCopy.botsHint(bots)}>
          <Pills
            label={gameCopy.peopleLabel}
            options={PEOPLE_OPTIONS}
            value={people}
            labels={PEOPLE_LABELS}
            onChange={(count) => onSeating(withPeople(seating, count))}
          />
        </Field>
        <ul className={styles.seats}>
          {seating.map((sitter, seat) => (
            <li key={seat} className={styles.seat}>
              <ColourMark seat={seat} />
              <span className={styles.colour}>{COLOUR_NAMES[seat]}</span>
              {isBot(sitter) && <ComputerTag />}
              <span className={styles.sitter}>
                <Select
                  value={sitter}
                  options={SITTERS.map((option) => ({
                    value: option,
                    label: SITTER_LABELS[option],
                    // Somebody has to be playing.
                    disabled: isBot(option) && !isBot(sitter) && people === 1,
                  }))}
                  onChange={(value) => changeSitter(seat, value)}
                  ariaLabel={gameCopy.seatLabel(COLOUR_NAMES[seat])}
                />
              </span>
            </li>
          ))}
        </ul>
      </SheetSection>

      {bots > 0 && (
        <SheetSection title={gameCopy.botsTitle}>
          <Field label={stageCopy.difficultyLabel} hint={DIFFICULTY_BLURBS[difficulty]}>
            <Pills
              label={stageCopy.difficultyLabel}
              options={DIFFICULTIES}
              value={difficulty}
              labels={DIFFICULTY_LABELS}
              onChange={onDifficulty}
            />
          </Field>
          <dl className={styles.bots}>
            {PERSONALITIES.map((personality) => (
              <div key={personality}>
                <dt>{SITTER_LABELS[personality]}</dt>
                <dd>{BOT_BLURBS[personality]}</dd>
              </div>
            ))}
          </dl>
        </SheetSection>
      )}

      <SheetSection title={gameCopy.scoringTitle}>
        <p className={styles.scoring}>{gameCopy.scoring}</p>
      </SheetSection>
    </SettingsSheet>
  )
}
