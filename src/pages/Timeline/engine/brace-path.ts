import { CURL, TIP_HALF } from './layout'

type BraceShape = {
  braceTop: number
  braceBottom: number
  openTop: boolean
  openBottom: boolean
  pinch: number
  heads: boolean
  tipY: number
}

/** How far right of its lane a brace reaches, where its line out begins. */
export const braceReach = (heads: boolean): number => CURL + (heads ? CURL : TIP_HALF)

/** One continuous line for a whole curly brace whose lane starts at `x`, drawn from the top down. */
export function bracePath(
  { braceTop, braceBottom, openTop, openBottom, pinch, heads, tipY }: BraceShape,
  x: number
): string {
  const spine = x + CURL
  const point = x + braceReach(heads)
  const curl = CURL * pinch
  const half = TIP_HALF * pinch

  const bottomEnd = openBottom
    ? `L${spine} ${braceBottom}`
    : `L${spine} ${braceBottom - curl} Q${spine} ${braceBottom} ${x} ${braceBottom}`
  const topCurl = `M${x} ${braceTop} Q${spine} ${braceTop} ${spine} ${braceTop + curl}`
  if (heads) {
    const turnOut = `M${point} ${braceTop} Q${spine} ${braceTop} ${spine} ${braceTop + curl}`
    return `${openTop ? '' : `${topCurl} `}${turnOut} ${bottomEnd}`
  }
  return [
    openTop ? `M${spine} ${braceTop}` : topCurl,
    `L${spine} ${tipY - half}`,
    `C${spine} ${tipY - half * 0.3} ${spine + 2} ${tipY} ${point} ${tipY}`,
    `C${spine + 2} ${tipY} ${spine} ${tipY + half * 0.3} ${spine} ${tipY + half}`,
    bottomEnd,
  ].join(' ')
}
