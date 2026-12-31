import { createToggleStore } from '../utils/toggle-store'

export const {
  start: startScreensaver,
  stop: stopScreensaver,
  isOn: isScreensaverRunning,
  useIsOn: useScreensaverRunning,
} = createToggleStore()
