import { useEffect, useState } from 'react'
import { startLoadShedding } from '../loadShedding/outage-store'
import { startGrapple, startMouseGrapple } from './grapple'
import { DEMO_PANEL } from './overlay-canvas'
import { startDrySand, startFluidSand } from './sand'
import styles from './demos.module.scss'

type Demo = {
  name: string
  hint: string
  start: () => () => void
}

const demos: Demo[] = [
  {
    name: 'Sand that piles',
    hint: 'Hold the mouse down to pour. It lands on the words and scrolls with them.',
    start: startDrySand,
  },
  {
    name: 'Sand that flows',
    hint: 'Hold the mouse down to pour. It slides off the words and finds its way down the page.',
    start: startFluidSand,
  },
  {
    name: 'Grapple, fixed hook',
    hint: 'Hold the mouse to fire the hook and swing. Let go to fly.',
    start: startGrapple,
  },
  {
    name: 'Grapple, hook on the mouse',
    hint: 'Hold the mouse down to hook the ball, then swing it about. Let go to throw it.',
    start: startMouseGrapple,
  },
]

/** A panel of rough versions to try, on the dev server only. */
export function Demos() {
  const [running, setRunning] = useState<Demo | null>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => running?.start(), [running])

  return (
    <>
      <div id={DEMO_PANEL} className={styles.panel}>
        {running ? (
          <>
            <span>{running.hint}</span>
            <button type="button" onClick={() => setRunning(null)}>
              Stop
            </button>
          </>
        ) : (
          <>
            {open &&
              demos.map((demo) => (
                <button key={demo.name} type="button" onClick={() => setRunning(demo)}>
                  {demo.name}
                </button>
              ))}
            {open && (
              <button type="button" onClick={() => startLoadShedding(4)}>
                Load shedding
              </button>
            )}
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? 'Hide' : 'Demos'}
            </button>
          </>
        )}
      </div>
    </>
  )
}
