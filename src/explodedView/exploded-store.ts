import { createToggleStore } from '../utils/toggle-store'

export const {
  start: explodePage,
  stop: rebuildPage,
  isOn: isPageExploded,
  useIsOn: usePageExploded,
} = createToggleStore()
