import { forwardRef } from 'react'
import { doors, map, WALL } from './data'
import styles from './Maze.module.scss'

const squares = map.flatMap((row, y) => [...row].map((square, x) => ({ square, x, y })))

/** The maze from above. The marker is moved by the maze itself, which changes far too often for React. */
export const MazeMap = forwardRef<SVGGElement>(function MazeMap(_, marker) {
  return (
    <svg
      className={styles.map}
      viewBox={`0 0 ${map[0].length} ${map.length}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {squares.map(({ square, x, y }) =>
        square === WALL || doors[square] ? (
          <rect
            key={`${x},${y}`}
            className={square === WALL ? styles.wall : styles.exit}
            x={x}
            y={y}
            width={1}
            height={1}
          />
        ) : null
      )}
      <g ref={marker} className={styles.player} shapeRendering="geometricPrecision">
        <path d="M0.62 0 -0.42 0.44 -0.2 0 -0.42 -0.44Z" />
      </g>
    </svg>
  )
})
