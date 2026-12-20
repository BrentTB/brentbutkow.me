import { useCallback, useEffect, useRef } from 'react'
import { ShareOutcome, useShareNote } from '../../../components/utils/useShareNote'
import { SHARE_NOTE_LINGER, copy } from '../data'
import { GeneratorParams, decodeParams, encodeParams } from '../engine/share'

export type ShareParams = {
  note: string | null
  outcome: ShareOutcome
  share(params: GeneratorParams): void
}

/**
 * Both directions of a shared map. On arrival, hands the page whatever the hash describes (or null) exactly
 * once; on request, writes the current settings into the hash and the clipboard. A map is only a seed and a few
 * settings, so the link is short and nothing has to be compressed.
 */
export function useShareParams(onArrive: (params: GeneratorParams | null) => void): ShareParams {
  const { note, outcome, say, publish } = useShareNote(SHARE_NOTE_LINGER)
  const onArriveRef = useRef(onArrive)
  onArriveRef.current = onArrive

  // Guarded by a ref, not the effect's dependencies: sharing rewrites the hash, and StrictMode remounts.
  const arrivalRef = useRef(false)
  useEffect(() => {
    if (arrivalRef.current) return
    arrivalRef.current = true
    const params = decodeParams(window.location.hash)
    onArriveRef.current(params)
    if (params) say(copy.share.loaded, ShareOutcome.loaded)
  }, [say])

  const share = useCallback(
    (params: GeneratorParams) => {
      const link = `${window.location.origin}${window.location.pathname}#${encodeParams(params)}`
      void publish(link, { copied: copy.share.copied, inBar: copy.share.inBar })
    },
    [publish]
  )

  return { note, outcome, share }
}
