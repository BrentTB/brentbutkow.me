export type Project = {
  name: string
  /** The domain the project works in, for the row's left rail. Shown uppercased. */
  label: string
  href: string
  blurb: string
  /** Opens in a new tab instead of routing, for projects that live on their own domain. */
  external?: boolean
  /** A Fun-mode aside shown under the real copy. */
  funNote?: string
}

// Substantial builds. Room to grow as more ship.
export const projects: Project[] = [
  {
    name: 'Recall Radar',
    label: 'Food safety',
    href: '/projects/recall-radar',
    funNote: "Reads food recall notices from over 5 countries every day, so you don't have to.",
    blurb:
      'A live US, UK, EU, Canada and South Africa food-recall dashboard. Full-stack: a Python/FastAPI service ingests FDA, USDA, NCC, CFIA, FSA, and RASFF data daily, sorts each recall by cause, uses an ML model to predict a severity class where the regulator gives none, and serves it all to this React + TypeScript frontend.',
  },
  {
    name: 'Nimble Toolbox',
    label: 'Web tools',
    href: 'https://nimbletoolbox.com',
    external: true,
    funNote: 'An experiment in whether Google will pay my rent. Results pending.',
    blurb:
      'Image, PDF, text and code utilities that all run inside your browser tab, so files never get uploaded anywhere. Astro static pages with React islands, hosted on Cloudflare Pages, with no server required. An experiment in whether search traffic alone can make a static site pay for itself.',
  },
]
