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
    description: 'Typed a command into the terminal.',
  },
  [VisitorAchievement.beatComputer]: {
    title: 'Smarter than a computer',
    description: "Beat the computer at a game. Was it on easy? I won't ask.",
  },
  [VisitorAchievement.completionist]: {
    title: 'Completionist',
    description:
      "Every trophy unlocked. You've officially seen more of this site than my family has.",
  },
}

/** Display order on the Achievements page. */
export const VISITOR_ACHIEVEMENT_ORDER: readonly VisitorAchievement[] = [
  VisitorAchievement.everyPage,
  VisitorAchievement.usedTerminal,
  VisitorAchievement.foundTheVoid,
  VisitorAchievement.beatComputer,
  VisitorAchievement.indecisive,
  VisitorAchievement.completionist,
]
