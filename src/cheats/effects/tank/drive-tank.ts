import { NOTICE_MS } from '../../../components/CheatHud/CheatHud'
import { Debris, findDebris } from '../debris/find-debris'
import { createLayer, createShard, playOver, sourcesOf } from '../debris/overlay'
import { chooseGround, flatten, isInTheWay, planDrive, View } from './route'
import { createTank, HULL_SHARE, startEngine } from './tank-art'

const PARKED_MS = 3200
/** Rolls in as the "Cheat activated" popup is leaving, which would otherwise cover it. */
export const TANK_DELAY_MS = NOTICE_MS - 500

/** What can be seen, which leaves out an open on-screen keyboard. */
function visibleBand(): View {
  const view = window.visualViewport
  const top = view?.offsetTop ?? 0
  return { top, bottom: top + (view?.height ?? window.innerHeight) }
}

/** Every piece that goes missing when `hidden` turn see-through, theirs and their children's. */
const piecesInside = (debris: Debris[], hidden: Element[]): Debris[] =>
  debris.filter(({ source }) => hidden.some((element) => element.contains(source)))

/** Reduced motion: the tank fades in where it would have driven, over text that fades out and back. */
function park(tank: HTMLElement, sources: Element[]): Animation[] {
  tank.style.left = `calc(50% - ${tank.offsetWidth / 2}px)`
  const timing = { duration: PARKED_MS }
  return [
    tank.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
      timing
    ),
    ...sources.map((source) =>
      source.animate(
        [
          { opacity: 1 },
          { opacity: 0.2, offset: 0.2 },
          { opacity: 0.2, offset: 0.8 },
          { opacity: 1 },
        ],
        timing
      )
    ),
  ]
}

function rollIn(root: Element, still: boolean): () => void {
  const debris = findDebris(root)
  const layer = createLayer()
  const tank = createTank()
  layer.append(tank)
  document.body.append(layer)

  const { offsetWidth: tankWidth, offsetHeight: tankHeight } = tank
  const ground = chooseGround(debris, tankHeight, visibleBand())
  const flattened = new Set(debris.filter((piece) => isInTheWay(piece, ground, tankHeight)))
  const sources = sourcesOf([...flattened])
  tank.style.top = `${ground - tankHeight + window.scrollY}px`
  if (still) return playOver(layer, [], park(tank, sources), PARKED_MS)

  const drive = planDrive(document.documentElement.clientWidth, tankWidth)
  const animations = startEngine(tank)
  for (const piece of piecesInside(debris, sources)) {
    const shard = createShard(piece)
    layer.insertBefore(shard, tank)
    if (!flattened.has(piece)) continue
    shard.style.transformOrigin = 'bottom'
    animations.push(
      shard.animate(flatten(piece, drive, tankWidth * HULL_SHARE), { duration: drive.total })
    )
  }
  tank.style.left = `${-tankWidth}px`
  animations.push(
    tank.animate(
      [
        { transform: 'translateX(0)' },
        { transform: `translateX(${drive.pageWidth + tankWidth}px)` },
      ],
      { duration: drive.driveMs, fill: 'forwards' }
    )
  )
  return playOver(layer, sources, animations, drive.total)
}

/**
 * Drives a tank once across `root`, flattening the text in its way, which then springs back. With
 * `still` set (reduced motion) the tank fades in and out instead. Returns a function that ends it early.
 */
export function driveTank(root: Element, still: boolean): () => void {
  let stop = () => {}
  const timer = setTimeout(() => {
    stop = rollIn(root, still)
  }, TANK_DELAY_MS)
  return () => {
    clearTimeout(timer)
    stop()
  }
}
