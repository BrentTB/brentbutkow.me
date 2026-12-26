export type HeroContent = {
  eyebrow: string
  /** Other identities the hero eyebrow periodically retypes, returning to `eyebrow` between each. */
  eyebrowAlternates?: string[]
  /** Extra identities appended to the rotation in Fun mode only. */
  eyebrowAlternatesFun?: string[]
  title: string
  subtitle: string
  subtitleFun: string
  actions: HeroAction[]
}

// The hero keeps a single gold primary; everything else is a quiet mono text link.
export const HeroActionVariant = { primary: 'primary', link: 'link' } as const
export type HeroActionVariant = (typeof HeroActionVariant)[keyof typeof HeroActionVariant]

type HeroAction = {
  label: string
  href: string
  variant?: HeroActionVariant
  onlyShowInFunMode?: boolean
  /** Render as a plain anchor (opens in a new tab) instead of a router link — for files/external URLs. */
  external?: boolean
}

export type ExperienceProject = {
  company: string
  period: string
  description: string[]
  skills: string[]
  /** A Fun-mode aside shown under the real copy. */
  funNote?: string
}

export type Experience = {
  role: string
  company: string
  companyLink: string
  period: string
  description?: string[]
  skills?: string[]
  experienceProjects?: ExperienceProject[]
  /** A Fun-mode aside shown under the real copy. */
  funNote?: string
}

export type ContactPlatform = {
  platform: string
  shownName: string
  url: string
  logoPath: string
}

/** How an achievement shows up in Fun mode: the medal it unlocks as. */
export const Medal = { gold: 'gold', silver: 'silver' } as const
export type Medal = (typeof Medal)[keyof typeof Medal]

export type Award = {
  label: string
  medal: Medal
}

export type Education = {
  institution: string
  degree: string
  period: string
  description: string[]
  link?: string
  achievements?: Award[]
  /** A Fun-mode aside shown under the real copy. */
  funNote?: string
}

export type FunItem = {
  title: string
  description: string
  /** How the list classifies this row — a kind (`Tool`, `Board`) or an era (`3rd Year`). Shown uppercased. */
  label: string
  /** Set on a row that opens onto a list of its own, e.g. `4 games`. Renders emphasised, with the count. */
  hub?: string
  link?: string
  image?: string
  /** A Fun-mode aside shown under the real copy. */
  funNote?: string
}

export type Achievement = {
  year: number
  title: string
  description?: string
  link?: string
  onlyShowInFunMode?: boolean
}
