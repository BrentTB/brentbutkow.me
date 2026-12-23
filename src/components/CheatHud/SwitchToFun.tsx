import styles from './SwitchToFun.module.scss'

export const SWITCH_TO_FUN = 'Switch to Fun mode'

type SwitchToFunProps = {
  onClick: () => void
  className?: string
}

/** A line of a terminal you can click, offered after a cheat is turned down. */
export function SwitchToFun({ onClick, className }: SwitchToFunProps) {
  return (
    <button
      type="button"
      className={[styles.switch, className].filter(Boolean).join(' ')}
      onClick={onClick}
    >
      <span aria-hidden="true">&gt; </span>
      <span className={styles.label}>{SWITCH_TO_FUN}</span>
    </button>
  )
}
