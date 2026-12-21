import { useCallback, useRef } from 'react'

/**
 * Which field a sheet should focus when it opens. Fields register under a key; `aim` picks one before
 * the sheet opens (or `null` for none), and `target` hands it to the sheet as it opens.
 */
export function useFieldFocus<K extends string>() {
  const fields = useRef(new Map<K, HTMLElement>())
  const aimed = useRef<K | null>(null)

  const register = useCallback(
    (key: K) => (element: HTMLElement | null) => {
      if (element === null) fields.current.delete(key)
      else fields.current.set(key, element)
    },
    []
  )

  const aim = useCallback((key: K | null) => {
    aimed.current = key
  }, [])

  const target = useCallback(
    () => (aimed.current === null ? null : (fields.current.get(aimed.current) ?? null)),
    []
  )

  return { register, aim, target }
}
