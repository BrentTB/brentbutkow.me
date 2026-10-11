import { useCallback, useEffect, useRef } from 'react'
import { ShareOutcome, useShareNote } from '../../../components/utils/useShareNote'
import { SHARE_NOTE_LINGER, copy } from '../data'
import { MazeParams, decodeMazeParams, encodeMazeParams } from '../engine/share'

export type ShareParams = {
  note: string | null
  outcome: ShareOutcome
  share(params: MazeParams): void
}

/**
 * Both directions of a shared maze. On arrival, hands the page whatever the hash describes (or null) exactly
 * once; on request, writes the current maze into the hash and the clipboard. A maze is only a seed and a few
 * settings, so the link is short and nothing has to be compressed.
 */
export function useShareParams(onArrive: (params: MazeParams | null) => void): ShareParams {
  const { note, outcome, say, publish } = useShareNote(SHARE_NOTE_LINGER)
  const onArriveRef = useRef(onArrive)
  onArriveRef.current = onArrive

  // Guarded by a ref, not the effect's dependencies: sharing rewrites the hash, and StrictMode remounts.
  const arrivalRef = useRef(false)
  useEffect(() => {
    if (arrivalRef.current) return
    arrivalRef.current = true
    const params = decodeMazeParams(window.location.hash)
    onArriveRef.current(params)
    if (params) say(copy.share.loaded, ShareOutcome.loaded)
  }, [say])

  const share = useCallback(
    (params: MazeParams) => {
      const link = `${window.location.origin}${window.location.pathname}#${encodeMazeParams(params)}`
      void publish(link, { copied: copy.share.copied, inBar: copy.share.inBar })
    },
    [publish]
  )

  return { note, outcome, share }
}
