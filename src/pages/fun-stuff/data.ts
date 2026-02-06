import { FunItem } from '../../data/data.types'

export const funStuffSubRoutes = {
  gulagSort: '/gulag-sort',
  ticTacToe: '/4x4x4-tic-tac-toe',
  courseProjects: '/course-projects',
}

export const funStuff: FunItem[] = [
  {
    title: 'Gulag Sort',
    description: 'My first self-developed sorting algorithm, based on the (joke) Stalin sort',
    link: funStuffSubRoutes.gulagSort,
  },
  {
    title: '4x4x4 Tik Tac Toe',
    description:
      'A fun game my dad taught me, and a spin on normal tic tac toe. Play against an AI or a friend in this complex take on a simple game',
    link: funStuffSubRoutes.ticTacToe,
  },
  {
    title: 'brentbutkow.me / butkow.com',
    description:
      'My first website, a personal project built using React and TypeScript (Surprise: you are already here!)',
  },
  {
    title: 'Course Projects - GitHub',
    description:
      'A collection of software projects I created while in School and University in GitHub',
    link: funStuffSubRoutes.courseProjects,
  },
]
