import { createToggleStore } from '../utils/toggle-store'

export const {
  start: startGrapple,
  stop: stopGrapple,
  isOn: isGrappleOut,
  useIsOn: useGrappleOut,
} = createToggleStore()
