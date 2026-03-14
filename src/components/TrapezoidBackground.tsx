import { useMemo } from 'react'
import styles from './TrapezoidBackground.module.scss'

// Minimal trapezoid shapes (relative coordinates)
const SHAPES = [
  {
    points: [
      [0, 0],
      [1, 0.1],
      [1.2, 1],
      [-0.2, 1.1],
    ],
  },
  {
    points: [
      [0, 0],
      [1.2, 0],
      [1.4, 1],
      [-0.2, 1],
    ],
  },
  {
    points: [
      [0, 0],
      [1.1, 0],
      [1.3, 1],
      [0.2, 1.1],
    ],
  },
  {
    points: [
      [0, 0],
      [1, 0],
      [1.2, 1],
      [0.1, 1.2],
    ],
  },
  {
    points: [
      [0, 0],
      [1, 0],
      [1.1, 1],
      [0.1, 1.1],
    ],
  },
]

const COLOURS = ['#5d826c', '#000000', '#ff0000', '#b94405', '#a132b4']

// Function to scale and offset points
function getScaledPoints(
  points: number[][],
  sizeMultiplierX: number,
  sizeMultiplierY: number,
  heightOffset: number
) {
  return points
    .map(([x, y]) => `${x * sizeMultiplierX},${y * sizeMultiplierY + heightOffset}`)
    .join(' ')
}

export default function TrapezoidBackground({ shapeCount = SHAPES.length }) {
  const screenHeight = window.innerHeight
  const heightOffsets = useMemo(
    () =>
      Array.from({ length: shapeCount }, () => Math.random() * screenHeight).map((offset) =>
        Math.round(offset)
      ), // Random vertical offset between 0vh and 100vh
    [shapeCount]
  )
  console.log(heightOffsets)

  const opacityValues = useMemo(
    () =>
      Array.from({ length: shapeCount }, () => 0.05 + Math.random() * 0.05).map((opacity) =>
        parseFloat(opacity.toFixed(2))
      ), // Random opacity between 0.6 and 0.9
    [shapeCount]
  )

  const colourIndexes = useMemo(
    () => Array.from({ length: shapeCount }, () => Math.floor(Math.random() * COLOURS.length)), // Random index for colours array
    [shapeCount]
  )

  const initialAnimationDurationAndDelays: { delay: number; duration: number }[] = useMemo(
    () =>
      Array.from({ length: shapeCount }, () => {
        const duration = 40 + Math.random() * 50 // Random duration between 40s and 90s
        const delay = -(Math.random() * duration) // Random negative value from 0 to duration
        return { delay: Math.round(delay), duration: Math.round(duration) }
      }),
    [shapeCount]
  )

  return (
    <svg
      className={styles.trapezoidBg}
      width="100vw"
      height="100vh"
      viewBox="0 0 1920 1080"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {Array.from({ length: shapeCount }).map((_, i) => {
        const shape = SHAPES[i % SHAPES.length]
        // Example: randomize size and height for each shape
        const sizeMultiplierX = 180 + Math.random() * 180 // 200-400px
        const sizeMultiplierY = 60 + Math.random() * 60 // 100-200px
        return (
          <polygon
            key={i}
            className={styles.trapezoidAnimation}
            points={getScaledPoints(
              shape.points,
              sizeMultiplierX,
              sizeMultiplierY,
              heightOffsets[i]
            )}
            fill={COLOURS[colourIndexes[i]]}
            opacity={opacityValues[i]}
            style={{
              animationDelay: `${initialAnimationDurationAndDelays[i].delay}s`,
              animationDuration: `${initialAnimationDurationAndDelays[i].duration}s`,
            }}
          />
        )
      })}
    </svg>
  )
}
