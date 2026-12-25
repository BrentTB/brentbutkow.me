import { FunItem } from '../../../../data/data.types'

export const gamesSubRoutes = {
  nullSpace: '/null-space',
  pixelWorldSimulator: '/pixel-world-simulator',
  ticTacToe: '/4x4x4-tic-tac-toe',
  othello: '/othello',
  boxedIn: '/boxed-in',
}

export const games: FunItem[] = [
  {
    title: 'Null Space',
    label: 'Arcade',
    description:
      'A space defense game where you control the fabric of space itself: launch meteors, create black holes, and warp reality to protect your ship',
    link: gamesSubRoutes.nullSpace,
    funNote: 'Not to be confused with "zero space", which is how much legroom I get on planes.',
  },
  {
    title: 'Pixel World Simulator',
    label: 'Sandbox',
    description:
      'A pixel sandbox: draw materials, pile them on top of each other, and watch how they react',
    link: gamesSubRoutes.pixelWorldSimulator,
    funNote: 'A physics simulator with a resolution 8x lower than even Minecraft.',
  },
  {
    title: '4×4×4 Tic-Tac-Toe',
    label: 'Board',
    description:
      'A game my dad taught me, also known as Qubic: four in a row on a 4×4 board, except the board is a cube four layers deep. Play a friend in person or online, or take on the computer',
    link: gamesSubRoutes.ticTacToe,
    funNote: "Tic-tac-toe is a kids' game, so this one must be easy too, right? ...Right?",
  },
  {
    title: 'Othello',
    label: 'Board',
    description:
      'Trap a row of your opponent’s discs and they all flip to your colour. One move can swing the whole board. Play a friend in person or online, or take on the computer, and size it down to a quick 6×6 or up to a longer 10×10',
    link: gamesSubRoutes.othello,
    funNote:
      'If you can beat the hard bot, honestly, please let me know. This thing haunts my dreams now.',
  },
  {
    title: 'Boxed In',
    label: 'Board',
    description:
      'Four colours start in the corners and fight over one board. Your pieces can only touch each other at the corners, so it fills up quicker than you think. Play against three bots, or pass one screen around between up to four people',
    link: gamesSubRoutes.boxedIn,
    funNote: "The bots aren't ganging up on you. Well, Blocker is, but only if you're winning.",
  },
]
