import { useId } from 'react'
import { HOUSE_BOTS, getHouseBot } from '../../bots/house'
import styles from './BotPicker.module.scss'

type BotPickerProps = {
  label: string
  value: string
  onChange: (id: string) => void
}

export function BotPicker({ label, value, onChange }: BotPickerProps) {
  const id = useId()
  const selected = getHouseBot(value)
  return (
    <div className={styles.picker}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={styles.select}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {HOUSE_BOTS.map((bot) => (
          <option key={bot.id} value={bot.id}>
            {bot.name}
          </option>
        ))}
      </select>
      {selected && <p className={styles.tagline}>{selected.tagline}</p>}
    </div>
  )
}
