import { FunItem } from '../../data/data.types'
import { pluralize } from '../../utils/pluralize'
import { games } from './subpages/Games/data'

export const funStuffSubRoutes = {
  gulagSort: '/gulag-sort',
  courseProjects: '/course-projects',
  games: '/games',
  asciiArt: '/ascii-art',
  imageEncoder: '/image-encoder',
  maliciousUx: '/malicious-ux',
}

export const funStuff: FunItem[] = [
  {
    title: 'Games',
    label: 'Collection',
    hub: pluralize(games.length, 'game', 'games'),
    description:
      'Space games, classic games, and other interactive experiments (playable right in your browser)',
    link: funStuffSubRoutes.games,
    funNote: 'Mostly built when I should have been doing something else.',
  },
  {
    title: 'ASCII Art Studio',
    label: 'Tool',
    description:
      'Turn a photo, video, or your webcam into live ASCII art, right in your browser. A TypeScript port of my Python vidToAscii tool',
    link: funStuffSubRoutes.asciiArt,
    funNote: 'Your webcam, but every pixel is a letter. Surprisingly flattering.',
  },
  {
    title: 'Image Encoder',
    label: 'Tool',
    description:
      'Hide a secret message inside a picture by changing its pixel colors, lock it with a key, and reveal it again. It all runs in your browser',
    link: funStuffSubRoutes.imageEncoder,
    funNote:
      "I don't know why you need to hide a secret message in a picture of your cat, but hey, I won't pry.",
  },
  {
    title: 'Malicious UX',
    label: 'Exhibit',
    description:
      'A collection of deliberately hostile interface design, with buttons that run away from your cursor, a setting that switches itself back on when you look away, and a form that quietly eats what you typed',
    link: funStuffSubRoutes.maliciousUx,
    funNote:
      'If you find any of these on other sites, just leave a comment linking this page, and shame them into being better designers.', //tbd
  },
  {
    title: 'Gulag Sort',
    label: 'Algorithm',
    description: 'My first self-developed sorting algorithm, based on the (joke) Stalin sort',
    link: funStuffSubRoutes.gulagSort,
    funNote: 'This time, everyone makes it back from the gulag. I promise.',
  },
  {
    title: 'brentbutkow.me / butkow.com',
    label: 'Source',
    description:
      'My first website, a personal project built using React and TypeScript, with a Python backend (Surprise: you are already here!)',
    link: 'https://github.com/BrentTB/brentbutkow.me',
    funNote:
      "You're looking at it. And if you find this interesting, please try find all the easter eggs hidden around. Hint: start with checking the favicon!",
  },
  {
    title: 'Course Projects - GitHub',
    label: 'Source',
    description:
      'A collection of software projects I created while in School and University in GitHub',
    link: funStuffSubRoutes.courseProjects,
    funNote: 'Proof that I did, in fact, do my homework.',
  },
]
