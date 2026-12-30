import { useWindowLink } from './useWindowLink'

/** Mounts the link between open windows inside the router and Fun-mode provider it needs. */
export function WindowLink() {
  useWindowLink()
  return null
}
