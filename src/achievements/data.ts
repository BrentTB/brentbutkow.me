import { TOGGLES_TO_UNLOCK, VisitorAchievement } from './visitor-achievements'

type VisitorAchievementCopy = {
  title: string
  description: string
}

export const visitorAchievementCopy: Record<VisitorAchievement, VisitorAchievementCopy> = {
  [VisitorAchievement.everyPage]: {
    title: 'Tourist',
    description: "You've seen every page. Honestly, thank you.",
  },
  [VisitorAchievement.foundTheVoid]: {
    title: 'Like the number 404?',
    description: "You found the page that doesn't exist.",
  },
  [VisitorAchievement.indecisive]: {
    title: 'Make up your mind',
    description: `Flipped the toggle ${TOGGLES_TO_UNLOCK} times. It does the same thing every time, I promise.`,
  },
  [VisitorAchievement.usedTerminal]: {
    title: "I'm in",
    description: 'Typed a command into the terminal. Very hacker of you.',
  },
  [VisitorAchievement.beatComputer]: {
    title: 'Smarter than a computer',
    description: "Beat the computer at a game. Was it on easy? I won't ask.",
  },
  [VisitorAchievement.journeyBegins]: {
    title: 'The journey begins',
    description:
      "You turned on Fun mode, and you've found the first trophy. But this is far from the end of your search.",
  },
  [VisitorAchievement.sentMessage]: {
    title: "You've got mail",
    description: "Sent me a message. You've already done more networking than I have this year.",
  },
  [VisitorAchievement.downloadedCv]: {
    title: 'Hire me?',
    description: 'Downloaded my CV. Do with that what you will.',
  },
  [VisitorAchievement.nightOwl]: {
    title: 'Night owl',
    description: "It's past midnight. Go to bed. Please.",
  },
  [VisitorAchievement.hidInImage]: {
    title: 'Hidden in plain sight',
    description: "Hid something inside an image. Whatever it is, I don't want to know.",
  },
  [VisitorAchievement.revealedSecret]: {
    title: 'Code breaker',
    description: 'Found the secret inside an image. Was it worth it?',
  },
  [VisitorAchievement.exportedAscii]: {
    title: 'Picasso',
    description: 'Turned a picture into text. Very retro of you.',
  },
  [VisitorAchievement.loadedPreset]: {
    title: "Someone else's mess",
    description:
      "Loaded a ready-made world. Building your own seemed like a lot of effort, didn't it?",
  },
  [VisitorAchievement.blewSomethingUp]: {
    title: 'Kaboom',
    description: "Blew something up in Pixel World. I hope this doesn't trigger anything in you.",
  },
  [VisitorAchievement.openedRecall]: {
    title: 'Food inspector',
    description: 'Opened a recall. Good luck eating anything from the shops now.',
  },
  [VisitorAchievement.searchedCompany]: {
    title: 'Name and shame',
    description: "Looked up a company's recalls. Hopefully it wasn't your favourite one.",
  },
  [VisitorAchievement.watchedGulagSort]: {
    title: 'Witness',
    description: 'Watched a whole Gulag Sort, and survived to tell the tale.',
  },
  [VisitorAchievement.escapedMaliciousUx]: {
    title: 'Escape artist',
    description:
      "You escaped from the Malicious UX exhibit. Let's hope you never have to see them again in the wild.",
  },
  [VisitorAchievement.usedCheat]: {
    title: 'Cheater',
    description: 'Used a cheat code on a portfolio site. And it worked, somehow.',
  },
  [VisitorAchievement.sawCornerHit]: {
    title: 'Right in the corner',
    description:
      "Saw the screensaver hit the corner. You really have a lot of time on your hands, don't you?",
  },
  [VisitorAchievement.completionist]: {
    title: 'Completionist',
    description:
      "Every trophy unlocked. You've officially seen more of this site than my family has.",
  },
}

/** Display order on the Achievements page. */
export const VISITOR_ACHIEVEMENT_ORDER: readonly VisitorAchievement[] = [
  VisitorAchievement.journeyBegins,
  VisitorAchievement.everyPage,
  VisitorAchievement.usedTerminal,
  VisitorAchievement.foundTheVoid,
  VisitorAchievement.indecisive,
  VisitorAchievement.nightOwl,
  VisitorAchievement.downloadedCv,
  VisitorAchievement.sentMessage,
  VisitorAchievement.beatComputer,
  VisitorAchievement.hidInImage,
  VisitorAchievement.revealedSecret,
  VisitorAchievement.exportedAscii,
  VisitorAchievement.loadedPreset,
  VisitorAchievement.blewSomethingUp,
  VisitorAchievement.openedRecall,
  VisitorAchievement.searchedCompany,
  VisitorAchievement.watchedGulagSort,
  VisitorAchievement.escapedMaliciousUx,
  VisitorAchievement.usedCheat,
  VisitorAchievement.sawCornerHit,
  VisitorAchievement.completionist,
]
