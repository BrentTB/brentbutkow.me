import { useRef, type ReactNode } from 'react'
import { useDialogChrome } from '../../../components/utils/useDialogChrome'
import styles from './GameOverlay.module.scss'

type MenuDialogProps = {
  label: string
  onClose: () => void
  /**
   * Land on the first control, for a short menu whose first button is the safe one. Otherwise focus
   * lands on the overlay itself, so a long screen opens at its top instead of scrolled to a button.
   */
  focusFirstControl?: boolean
  children: ReactNode
}

/** A menu over the game that can be backed out of: Escape closes it and Tab stays off the HUD behind. */
export function MenuDialog({
  label,
  onClose,
  focusFirstControl = false,
  children,
}: MenuDialogProps) {
  const overlayRef = useRef<HTMLDivElement>(null)
  const { panelRef } = useDialogChrome(
    () => {
      // In real fullscreen the browser owns Escape: that press leaves fullscreen, not the menu.
      if (!document.fullscreenElement) onClose()
    },
    focusFirstControl ? undefined : overlayRef
  )

  return (
    <div
      ref={overlayRef}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
    >
      <div ref={panelRef} className={styles.content}>
        {children}
      </div>
    </div>
  )
}
