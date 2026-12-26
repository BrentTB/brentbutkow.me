import { CSSProperties, ReactNode } from 'react'
import { CURL, TIP_HALF } from '../engine/layout'
import styles from './Brace.module.scss'

type BraceProps = {
  className: string
  style: CSSProperties
  /** An open end has no curl: the entry carries on past it. */
  openTop: boolean
  openBottom: boolean
  /** The tip, placed or sticky, plus anything travelling with it. */
  children: ReactNode
}

/**
 * A curly brace as tall as its box. The straight parts grow out of the tip and are clipped at the
 * curls, so the tip can sit anywhere along the brace, or stick to the viewport, without redrawing it.
 */
export function Brace({ className, style, openTop, openBottom, children }: BraceProps) {
  return (
    <div className={className} style={style}>
      {!openTop && <Curl className={styles.curlTop} />}
      {!openBottom && <Curl className={styles.curlBottom} />}
      <div
        className={styles.spine}
        style={{ top: openTop ? 0 : CURL, bottom: openBottom ? 0 : CURL }}
      >
        {children}
      </div>
    </div>
  )
}

function Curl({ className }: { className: string }) {
  return (
    <svg className={className} width={CURL + 1} height={CURL} aria-hidden="true">
      <path d={`M0 0.75 Q${CURL} 0.75 ${CURL} ${CURL}`} />
    </svg>
  )
}

type BraceTipProps = {
  /** Pixels from the spine's top to the point of the tip. */
  y: number
  /** A straight line from the tip to the label, for a tip that travels with it. */
  reach?: number
}

export function BraceTip({ y, reach = 0 }: BraceTipProps) {
  const point = CURL + TIP_HALF
  return (
    <span className={styles.tip} style={{ top: y - TIP_HALF }} aria-hidden="true">
      <svg width={point + reach} height={TIP_HALF * 2}>
        <path
          d={`M${CURL} 0 C${CURL} ${TIP_HALF * 0.7} ${CURL + 2} ${TIP_HALF} ${point} ${TIP_HALF} C${CURL + 2} ${TIP_HALF} ${CURL} ${TIP_HALF * 1.3} ${CURL} ${TIP_HALF * 2}`}
        />
        {reach > 0 && <path d={`M${point} ${TIP_HALF} h${reach}`} />}
      </svg>
    </span>
  )
}
