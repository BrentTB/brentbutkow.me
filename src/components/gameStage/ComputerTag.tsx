import { stageCopy } from './stage-copy'
import styles from './ComputerTag.module.scss'

/** Marks which player the computer holds in the sheet's Players rows, since the name is free text. */
export function ComputerTag() {
  return <span className={styles.tag}>{stageCopy.computerTag}</span>
}
