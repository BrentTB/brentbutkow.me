import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * How the last share attempt went, for the control to show at a glance. The note says what happened in words;
 * this is so a visitor who is not reading the line underneath still sees whether it worked.
 */
export const ShareOutcome = {
  idle: 'idle',
  copied: 'copied',
  /** Something read out of the link on arrival: it worked, but the visitor copied nothing. */
  loaded: 'loaded',
  /** The link is good but the clipboard refused it, so it is only in the address bar. */
  inBar: 'inBar',
  refused: 'refused',
} as const
export type ShareOutcome = (typeof ShareOutcome)[keyof typeof ShareOutcome]

export type ShareNote = {
  /** What just happened with the link. Clears itself, so it never becomes part of the furniture. */
  note: string | null
  outcome: ShareOutcome
  say(message: string, outcome: ShareOutcome): void
  /** False once the component has gone, so async work (a clipboard prompt) can drop its result. */
  isMounted(): boolean
  /**
   * Puts `link` in the address bar, then on the clipboard, and says which of the two worked. The address bar
   * goes first so that, where the clipboard is refused, the link is still sitting there.
   */
  publish(link: string, messages: { copied: string; inBar: string }): Promise<void>
}

/** The note-and-outcome half of a share control: the clipboard, the address bar, and a note that clears. */
export function useShareNote(lingerMs: number): ShareNote {
  const [note, setNote] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<ShareOutcome>(ShareOutcome.idle)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const mountedRef = useRef(true)

  const say = useCallback(
    (message: string, result: ShareOutcome) => {
      setNote(message)
      setOutcome(result)
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        setNote(null)
        setOutcome(ShareOutcome.idle)
      }, lingerMs)
    },
    [lingerMs]
  )

  // Reset on every mount, not just at first render: StrictMode mounts, unmounts and remounts, and the
  // cleanup below would otherwise leave the flag stuck false — freezing share and swallowing every note.
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current !== null) clearTimeout(timerRef.current)
    }
  }, [])

  const isMounted = useCallback(() => mountedRef.current, [])

  const publish = useCallback(
    async (link: string, messages: { copied: string; inBar: string }) => {
      // `replaceState` rather than a navigation: the thing being shared is already on screen, and pushing
      // history would make the back button walk through every link the visitor has made.
      window.history.replaceState(null, '', link)
      try {
        await navigator.clipboard.writeText(link)
        if (mountedRef.current) say(messages.copied, ShareOutcome.copied)
      } catch {
        if (mountedRef.current) say(messages.inBar, ShareOutcome.inBar)
      }
    },
    [say]
  )

  return { note, outcome, say, isMounted, publish }
}
