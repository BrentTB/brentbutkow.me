import { useBigBang } from './big-bang/useBigBang'
import { useBubbleCars } from './bubble-cars/useBubbleCars'
import { useJetpack } from './jetpack/useJetpack'

/** The cheats that play with the page itself. Each one is a folder and a line here. */
export function PageCheats() {
  useJetpack()
  useBigBang()
  useBubbleCars()
  return null
}
