import { FunItem } from '../../../../data/data.types'

export const gamesSubRoutes = {
  nullSpace: '/null-space',
  // Proxy War is a Phase-1 prototype: routable + noindex, deliberately absent from the games
  // list and sitemap until it passes its fun gate (docs/specs/proxy-war.md).
  proxyWar: '/proxy-war',
}

export const games: FunItem[] = [
  {
    title: 'Null Space',
    description:
      'A space defense game where you control the fabric of space itself: launch meteors, create black holes, and warp reality to protect your ship',
    link: gamesSubRoutes.nullSpace,
  },
]
