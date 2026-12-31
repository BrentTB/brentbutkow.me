import { createToggleStore } from '../utils/toggle-store'

export const {
  start: openMaze,
  stop: closeMaze,
  isOn: isMazeOpen,
  useIsOn: useMazeOpen,
} = createToggleStore()
