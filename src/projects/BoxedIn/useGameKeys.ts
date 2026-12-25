import { useEffect, useRef } from 'react'

type GameKeys = {
  onTurn: () => void
  onFlip: () => void
  onEscape: () => void
}

/** Where keys already mean something else: typing, and the settings sheet with its menus. */
const ELSEWHERE = 'input, textarea, select, [contenteditable], dialog, [role="combobox"]'

/** R, F and Esc from anywhere on the page, so the mouse can stay on the board. */
export function useGameKeys(keys: GameKeys): void {
  const keysRef = useRef(keys)
  keysRef.current = keys

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.target instanceof Element && event.target.closest(ELSEWHERE) !== null) return
      const { onTurn, onFlip, onEscape } = keysRef.current
      if (event.key === 'Escape') onEscape()
      else if (event.key.toLowerCase() === 'r') onTurn()
      else if (event.key.toLowerCase() === 'f') onFlip()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}
