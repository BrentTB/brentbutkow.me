import { RefObject, useEffect, useRef } from 'react'

/** Anything a keyboard can land on inside a panel. */
const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'

type DialogChrome = {
  /** Put this on the panel: the Tab trap reads its contents. */
  panelRef: RefObject<HTMLDivElement>
}

/**
 * The keyboard side of a modal, shared by every dialog on the site: Escape closes, Tab cycles inside the
 * panel instead of wandering onto the world behind it, focus starts inside on open and goes back to
 * whatever opened it on close.
 *
 * `onClose` is read through a ref rather than depended on. A page behind a dialog may re-render many times
 * a second — a ticking clock or readout is enough — handing down a fresh callback each time. Depending on
 * it re-ran this effect constantly and yanked focus back to the first control mid-interaction.
 */
export function useDialogChrome(
  onClose: () => void,
  /** Where focus should land on open. Defaults to the first control in the panel. */
  initialFocusRef?: RefObject<HTMLElement | null>
): DialogChrome {
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const opener = document.activeElement
    const focusable = () => panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE)

    // A caller can name the landing control: a dialog whose first control is a switch invites flipping
    // it by feel, so those point focus at the button that closes or confirms instead.
    const landing = initialFocusRef?.current ?? focusable()?.[0]
    landing?.focus()

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const inside = focusable()
      if (inside === undefined || inside.length === 0) return
      const first = inside[0]
      const last = inside[inside.length - 1]
      const active = document.activeElement
      // Focus on the backdrop, or on nothing after a click there, enters the panel from either end.
      const adrift = active === panelRef.current || !panelRef.current?.contains(active)

      if (!event.shiftKey && (adrift || active === last)) {
        event.preventDefault()
        first.focus()
      } else if (event.shiftKey && (adrift || active === first)) {
        event.preventDefault()
        last.focus()
      }
    }

    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (opener instanceof HTMLElement) opener.focus()
    }
    // `initialFocusRef` is read once on open by design: this effect must not re-run on a parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { panelRef }
}
