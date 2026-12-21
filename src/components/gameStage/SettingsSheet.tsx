import { ReactNode, useEffect, useId, useRef } from 'react'
import { stageCopy } from './stage-copy'
import styles from './SettingsSheet.module.scss'

interface SettingsSheetProps {
  open: boolean
  onClose: () => void
  children: ReactNode
  /** The line at the foot that the starred fields point at. Left out, there is none. */
  footnote?: string
  /** The field to focus, text selected, as the sheet opens. Nothing returned, the browser picks. */
  initialFocus?: () => HTMLElement | null
}

/**
 * The game's settings as a modal sheet: from the right on a wide screen, from the bottom on a phone. A
 * native modal dialog, so focus is trapped, Esc closes it, and focus goes back to the opener.
 */
export function SettingsSheet({
  open,
  onClose,
  children,
  footnote,
  initialFocus,
}: SettingsSheetProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const initialFocusRef = useRef(initialFocus)
  initialFocusRef.current = initialFocus

  useEffect(() => {
    const dialog = ref.current
    if (dialog === null) return
    if (open && !dialog.open) {
      dialog.showModal()
      const field = initialFocusRef.current?.()
      if (field) {
        field.focus()
        if (field instanceof HTMLInputElement) field.select()
      }
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  /* A click on the backdrop lands on the dialog itself, since its content fills the box. Keyboard users
     have Esc and Done, so this listener is the pointer's way out, added here rather than as a JSX
     handler on a non-interactive element. */
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  useEffect(() => {
    const dialog = ref.current
    if (dialog === null) return
    const onClick = (event: MouseEvent) => {
      if (event.target === dialog) onCloseRef.current()
    }
    dialog.addEventListener('click', onClick)
    return () => dialog.removeEventListener('click', onClick)
  }, [])

  return (
    <dialog ref={ref} className={styles.sheet} onClose={onClose} aria-labelledby={titleId}>
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id={titleId} className={styles.title}>
            {stageCopy.sheetTitle}
          </h2>
          <button type="button" className={styles.done} onClick={onClose}>
            {stageCopy.done}
          </button>
        </div>
        <div className={styles.body}>{children}</div>
        {footnote !== undefined && (
          <p className={styles.footnote}>
            <span className={styles.mark} aria-hidden="true">
              *{' '}
            </span>
            {footnote}
          </p>
        )}
      </div>
    </dialog>
  )
}

/** A titled group of settings in the sheet. */
export function SheetSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className={styles.section} aria-labelledby={id}>
      <h3 id={id} className={styles.sectionTitle}>
        {title}
      </h3>
      {children}
    </section>
  )
}

interface FieldProps {
  label: string
  /** A line under the control. */
  hint?: string
  /** Points at the sheet's footnote: changing this starts a new game. */
  marked?: boolean
  children: ReactNode
}

/** One setting: its name, the control, and an optional line under it. */
export function Field({ label, hint, marked = false, children }: FieldProps) {
  return (
    <div className={styles.field}>
      <span className={styles.fieldLabel}>
        {label}
        {marked && (
          <span className={styles.mark} aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </span>
      {children}
      {hint !== undefined && <span className={styles.hint}>{hint}</span>}
    </div>
  )
}
