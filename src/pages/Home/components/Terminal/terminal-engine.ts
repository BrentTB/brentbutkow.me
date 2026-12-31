import { routePaths } from '../../../../routes/routes.paths'
import { projects } from '../../../Projects/data'
import { browsableRoutePaths, routesMeta, SITE_URL } from '../../../../routes/routes.meta'
import { Cheat, cheatForCode, refusalOf } from '../../../../cheats/cheat-codes'
import { STEAM_LOCOMOTIVE, cowsay } from './ascii'
import { cheatSheet } from './cheat-sheet'
import { DEFAULT_STAGE, MAX_STAGE, stageReply } from '../../../../loadShedding/load-shedding'
import { findProcess, INIT, Process, ProcessName } from '../../../../processes/processes'
import { pluralize } from '../../../../utils/pluralize'
import { gitBlame, gitLog, gitShow } from './git-log'
import { TEAPOT_ERROR } from '../../../Teapot/data'
import { plainCurlCard } from '../../../../curlCard/curl-card'

// ─── Command index ────────────────────────────────────────────────────────────
//
// Everyday commands (listed in `help`, Tab-completable):
//   help                 the command list
//   ls [page]            pages at a level · -a adds hidden files · -R renders the tree
//   tree                 the full page tree · -a adds hidden files
//   cd [page]            navigate — relative paths, ~, .., and `cd -` (back); aliases: open, goto
//   cat [page]           the page's one-line description (from routes.meta) · cat cv.pdf downloads the CV
//                        a project on its own domain is a .url link file: cat reads it, cd follows it
//   pwd                  where you are
//   joke                 a dad joke — shuffled round-robin; racier ones stay out of professional mode
//   clear / exit         wipe the log / close the terminal
//   a && b               runs one after the other, stopping at the first that fails
//   Input UX: Tab ghost-completion, ↑/↓ history, `/` or `~` focuses, Esc closes
//
// Unlisted but ordinary (works, just not in `help`/Tab):
//   pwd                  prints "~ - the home page" — real, but too trivial to advertise
//   echo [text]          echoes it back — a real shell built-in, not an egg
//
// Easter eggs (undocumented in `help`, not Tab-completed):
//   whoami                        mode-dependent identity (full-stack → full-snack in fun mode)
//   make-me-a-sandwich            "What? Make it yourself." — the xkcd 149 setup
//   sudo make-me-a-sandwich       "Okay." — the punchline; any other sudo gets the sudoers warning
//   fun                           flips the Fun-mode toggle
//   rm -rf / (or . ./* * ~ …)     fake delete, then lands on the 404 page
//   ls -a / tree -a               reveal the hidden entries: the dotfiles below + the '.404/' and
//                                 '.coffee/' folders
//   cd .404 / cd .coffee          enter a hidden folder (its real dotted name) — the 404 page, the teapot
//   cat .the-game                 "You just lost the game."
//   cat .homework                 rickroll — opens the official video in a new tab
//   cat .eyebrow                  explains the write below
//   cat .cheats                   a torn magazine page of cheat codes, some letters smudged out
//   HESOYAM, BRINGITON, …         GTA cheat codes (any case) — see src/cheats/cheat-codes.ts. Professional
//                                 turns them down and offers a line to click: `fun mode && [code]`
//   echo [text] > .eyebrow        queues [text] as the hero's next typed eyebrow line (one-shot);
//                                 the `>` redirect target Tab-completes to .eyebrow
//   try 'help'                    typing the placeholder literally → "real funny."
//   sl                            the ls typo → a steam locomotive chugs across the log
//   cowsay [text]                 an ASCII cow says [text] (defaults to "moo")
//   fullscreen / fs               grows the terminal in place (toggle); Escape shrinks it back
//   cmatrix / matrix              enters fullscreen + rains green glyphs; any key or click exits
//   screensaver                   starts the bouncing ~bb early; anything dismisses it
//   brew coffee                   the teapot page, which answers with a real HTTP 418
//   curl brentbutkow.me           the text card the real curl gets; /coffee is a 418, other hosts fail
//   top                           the site's own parts as running processes
//   kill [pid or name]            really removes one until a reload; also killall and pkill
//   git log / show / blame        a career as commits — see git-log.ts
//   loadshedding [stage]          the lights go out and the cursor is a torch; 0 brings them back. Refused
//                                 in Professional like the cheat codes. `ESKOM` is the same at stage 4
//   doom                          a first-person maze whose doors are the site's pages
//   explode                       the page pulled apart into its layers
//   grapple                       a ball on a rope to hook with the mouse and throw; again puts it away
//   I'm [x] / im [x] / i am [x]   the dad joke: "Hi [X], I'm Brent." (fun mode: "I'm the terminal!")
// ──────────────────────────────────────────────────────────────────────────────

// The virtual filesystem is the public route tree — one node per page a visitor can browse to.
// Private, redirect-only, and dynamic-param routes stay out.
type TerminalPage = {
  name: string
  path: string
  children: TerminalPage[]
}

// What the tree renderer draws: real pages (folders) plus the synthetic hidden entries. `isFile`
// marks a dotfile so it renders without a trailing slash; everything else is a folder.
type TreeEntry = { name: string; children: TreeEntry[]; isFile?: boolean }

// Derived, never listed: a hand-kept copy of the route tree is a copy somebody forgets, and this one had
// already gone stale by a whole page. Home is the root the terminal calls `~`, so it is not a child of it.
const browsablePaths = browsableRoutePaths.filter((path) => path !== routePaths.home)

function buildTree(paths: string[]): TerminalPage[] {
  const root: TerminalPage[] = []
  for (const path of paths) {
    const segments = path.split('/').filter(Boolean)
    let level = root
    let currentPath = ''
    for (const segment of segments) {
      currentPath += `/${segment}`
      let node = level.find((page) => page.name === segment)
      if (!node) {
        node = { name: segment, path: currentPath, children: [] }
        level.push(node)
      }
      level = node.children
    }
  }
  return root
}

const terminalPages: TerminalPage[] = buildTree(browsablePaths)

// A project hosted on its own domain has no route, so it hangs off the projects page as a link
// file: `cat` reads it, `cd` follows it into a new tab. Name, URL and blurb come from the projects
// page's own data, so the terminal never carries a second copy of them.
type LinkFile = { name: string; url: string; blurb: string }

const linkFileParent = routePaths.projects.split('/').filter(Boolean)

const linkFiles: LinkFile[] = projects
  .filter((project) => project.external)
  .map((project) => ({
    name: `${project.name.toLowerCase().replace(/\s+/g, '-')}.url`,
    url: project.href,
    blurb: project.blurb,
  }))

// Link files live in one folder, so a bare name anywhere else resolves to nothing.
function linkFilesAt(segments: string[]): LinkFile[] {
  const isParent =
    segments.length === linkFileParent.length &&
    linkFileParent.every((segment, index) => segments[index] === segment)
  return isParent ? linkFiles : []
}

function findLinkFile(segments: string[]): LinkFile | null {
  if (segments.length === 0) return null
  const name = segments[segments.length - 1]
  return linkFilesAt(segments.slice(0, -1)).find((file) => file.name === name) ?? null
}

const TerminalCommand = {
  help: 'help',
  ls: 'ls',
  tree: 'tree',
  cd: 'cd',
  open: 'open',
  goto: 'goto',
  pwd: 'pwd',
  joke: 'joke',
  clear: 'clear',
  exit: 'exit',
  whoami: 'whoami',
  sudo: 'sudo',
  fun: 'fun',
  cat: 'cat',
  rm: 'rm',
  echo: 'echo',
  try: 'try',
  sl: 'sl',
  cowsay: 'cowsay',
  fullscreen: 'fullscreen',
  fs: 'fs',
  cmatrix: 'cmatrix',
  matrix: 'matrix',
  screensaver: 'screensaver',
  brew: 'brew',
  curl: 'curl',
  top: 'top',
  kill: 'kill',
  killall: 'killall',
  pkill: 'pkill',
  git: 'git',
  loadshedding: 'loadshedding',
  doom: 'doom',
  explode: 'explode',
  grapple: 'grapple',
} as const
type TerminalCommand = (typeof TerminalCommand)[keyof typeof TerminalCommand]

// Commands offered by help + Tab — easter eggs stay discoverable, not advertised.
const publicCommands = [
  TerminalCommand.help,
  TerminalCommand.ls,
  TerminalCommand.tree,
  TerminalCommand.cd,
  TerminalCommand.cat,
  TerminalCommand.joke,
  TerminalCommand.clear,
  TerminalCommand.exit,
]

export const TerminalActionType = {
  navigate: 'navigate',
  back: 'back',
  openExternal: 'openExternal',
  setEyebrow: 'setEyebrow',
  animate: 'animate',
  toggleFullscreen: 'toggleFullscreen',
  matrix: 'matrix',
  toggleFun: 'toggleFun',
  downloadCv: 'downloadCv',
  cheat: 'cheat',
  screensaver: 'screensaver',
  kill: 'kill',
  loadShedding: 'loadShedding',
  maze: 'maze',
  explode: 'explode',
  grapple: 'grapple',
  clear: 'clear',
  exit: 'exit',
  none: 'none',
} as const
export type TerminalActionType = (typeof TerminalActionType)[keyof typeof TerminalActionType]

export type TerminalAction = {
  type: TerminalActionType
  path?: string
  text?: string
  cheat?: Cheat
  process?: ProcessName
  /** The load shedding stage to start. None brings the power back. */
  stage?: number
}

export type TerminalResult = {
  output: string[]
  action: TerminalAction
  // Render the output as monospace art (no wrapping, its own x-scroll) rather than prose.
  art?: boolean
  // Follow the output with a line that switches to Fun mode when clicked.
  offersFun?: boolean
  // Stops a chain here, as a non-zero exit code would.
  failed?: boolean
}

export type TerminalContext = {
  /** The page the command is run from. Page names are read from the home page wherever that is. */
  pathname: string
  isFunMode: boolean
  cvHref: string | null
  pickJoke: () => string
  isCheatOn: (cheat: Cheat) => boolean
  /** What is running, busiest first. */
  listProcesses: () => Process[]
  /** Whether a process hasn't been killed, listed in this mode or not. */
  isAlive: (name: ProcessName) => boolean
}

/** What clicking the offer of Fun mode types. Any words after `fun` are ignored. */
export const FUN_MODE_COMMAND = 'fun mode'

const none: TerminalAction = { type: TerminalActionType.none }

const fail = (message: string): TerminalResult => ({
  output: [message],
  action: none,
  failed: true,
})

/** What Professional mode answers to anything that counts as cheating. */
const refuse = (cheat: Cheat): TerminalResult => ({
  ...fail(refusalOf(cheat).text),
  offersFun: true,
})

const CHAIN = '&&'

/** The commands of a line, in order: each runs only if the one before it worked. */
export const splitChain = (line: string): string[] =>
  line.split(CHAIN).map((command) => command.trim())

export const joinChain = (commands: string[]): string => commands.join(` ${CHAIN} `)

export const CHAIN_ERROR = `syntax error near '${CHAIN}'`

// xkcd 149 — the bare request is the setup, sudo is the punchline.
const SANDWICH_REQUEST = /^make[- ]me[- ]a[- ]sandwich$/

// "I'm hungry" → "Hi Hungry, I'm Brent." Straight and curly apostrophes, or none at all.
const DAD_INTRO = /^(?:i['’]?m|i am)\s+(.+)$/i
const DAD_NAME = 'Brent'

function dadGreeting(rawName: string, isFunMode: boolean): string {
  const name = rawName.replace(/[.!?,]+$/, '').trim()
  if (name.toLowerCase() === DAD_NAME.toLowerCase()) return `No you're not. I'm ${DAD_NAME}.`
  const greeted = name.charAt(0).toUpperCase() + name.slice(1)
  return isFunMode ? `Hi ${greeted}, I'm the terminal!` : `Hi ${greeted}, I'm ${DAD_NAME}.`
}

const hasFlag = (args: string[], letter: string): boolean =>
  args.some((arg) => /^-[a-zA-Z]+$/.test(arg) && arg.includes(letter))

const HIDDEN_FILE = '.the-game'

// The classic hidden-folder gag — catting it opens the official upload in a new tab.
const RICKROLL_FILE = '.homework'
const RICKROLL_URL = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'

// Writable via `echo [text] > .eyebrow` — queues the hero's next typed eyebrow line.
const EYEBROW_FILE = '.eyebrow'

// A clue to the cheat codes, which work here and typed anywhere on the site.
const CHEATS_FILE = '.cheats'

const hiddenFiles = [CHEATS_FILE, EYEBROW_FILE, RICKROLL_FILE, HIDDEN_FILE]

// The hidden folders: unlike the dotfiles you `cat`, these are places you can enter, straight away.
// `meta` is the route whose description `cat` prints.
type HiddenDir = { name: string; path: string; meta: string }

const hiddenDirs: HiddenDir[] = [
  { name: '.404', path: '/404', meta: routePaths.notFound },
  { name: '.coffee', path: routePaths.coffee, meta: routePaths.coffee },
]

// Reached only by the real, dotted name; a dotless '404' points at nothing.
const findHiddenDir = (pathArg: string): HiddenDir | undefined =>
  hiddenDirs.find(({ name }) => name === pathArg)

// `rm -rf /` lands on the 404 page — any unknown path hits the catch-all route. The path is where
// everything you deleted went, so the 404's `cd dev/null` line reads as the punchline.
const RM_CRASH_PATH = '/dev/null'

const HELP_LINES = [
  'help          this list',
  'ls [page]     list pages here',
  'tree          the full page tree',
  'cd [page]     go to a page (Tab completes)',
  'cat [page]    a page in one line',
  'joke          one dad joke, on the house',
  'clear         wipe the screen',
  'exit          close the terminal',
  "and a few more you'll have to find yourself",
]

function findPage(segments: string[]): TerminalPage | null {
  let level = terminalPages
  let node: TerminalPage | null = null
  for (const segment of segments) {
    node = level.find((page) => page.name === segment) ?? null
    if (!node) return null
    level = node.children
  }
  return node
}

// Resolves a user-typed path ('projects', '/fun-stuff/games', '~/contact', '..') to segments.
// Returns null when the path walks above the root.
function toSegments(rawPath: string): string[] | null {
  const trimmed = rawPath.replace(/^~/, '')
  const segments: string[] = []
  for (const part of trimmed.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (segments.length === 0) return null
      segments.pop()
      continue
    }
    segments.push(part)
  }
  return segments
}

/** Whether `ls` or `tree` would find nothing at this path. */
function isMissingPage(pathArg: string | undefined): boolean {
  if (!pathArg || findHiddenDir(pathArg)) return false
  const segments = toSegments(pathArg)
  return !segments || (segments.length > 0 && !findPage(segments))
}

function listPages(pathArg: string | undefined, showHidden: boolean): string[] {
  let children = terminalPages
  let atRoot = true
  let listed: string[] = []
  if (pathArg) {
    // A hidden folder has no contents — listing it just echoes its own name, like any leaf page.
    if (findHiddenDir(pathArg)) return [pathArg]
    const segments = toSegments(pathArg)
    const node = segments ? findPage(segments) : null
    if (segments && segments.length === 0) {
      // Explicit root ('/', '~') — keep the top-level listing.
    } else if (!node) {
      return [`ls: ${pathArg}: no such page`]
    } else if (node.children.length === 0) {
      return [node.name]
    } else {
      children = node.children
      listed = segments ?? []
      atRoot = false
    }
  }
  // Every page is a place you can cd into, so all render as folders; only files render bare.
  const names = children.map((page) => `${page.name}/`)
  names.push(...linkFilesAt(listed).map((file) => file.name))
  // Hidden entries live at the site root only — the hidden folders plus the cat-able dotfiles.
  if (showHidden && atRoot) {
    names.unshift(...hiddenDirs.map(({ name }) => `${name}/`), ...hiddenFiles)
  }
  return [names.join('  ')]
}

function renderTree(pages: TreeEntry[], prefix: string, lines: string[]): void {
  pages.forEach((page, index) => {
    const isLast = index === pages.length - 1
    // Folders always carry a trailing slash (even when empty); only dotfiles render bare.
    const label = page.isFile ? page.name : `${page.name}/`
    lines.push(`${prefix}${isLast ? '└── ' : '├── '}${label}`)
    renderTree(page.children, `${prefix}${isLast ? '    ' : '│   '}`, lines)
  })
}

// Pages render as folders; the link files of a folder render as files beside its pages.
function treeEntriesFor(pages: TerminalPage[], segments: string[]): TreeEntry[] {
  return [
    ...pages.map((page) => ({
      name: page.name,
      children: treeEntriesFor(page.children, [...segments, page.name]),
    })),
    ...linkFilesAt(segments).map((file) => ({ name: file.name, children: [], isFile: true })),
  ]
}

// `scope` narrows the tree to a subtree (`ls -R [page]` / `tree [page]`); omit for the full tree.
function treePages(showHidden: boolean, scope?: { pathArg: string; cmd: string }): string[] {
  let pages: TreeEntry[] = treeEntriesFor(terminalPages, [])
  let rootLabel = '.'
  let atRoot = true
  if (scope) {
    // A hidden folder is empty — scoping to it just prints the folder itself.
    if (findHiddenDir(scope.pathArg)) return [`${scope.pathArg}/`]
    const segments = toSegments(scope.pathArg)
    const node = segments && segments.length > 0 ? findPage(segments) : null
    if (segments && segments.length === 0) {
      // Explicit root ('/', '~') — keep the full tree.
    } else if (!node) {
      return [`${scope.cmd}: ${scope.pathArg}: no such page`]
    } else {
      pages = treeEntriesFor(node.children, segments ?? [])
      rootLabel = `${node.name}/`
      atRoot = false
    }
  }
  // Hidden entries live at the site root only: the hidden folders plus the cat-able dotfiles.
  const hidden: TreeEntry[] = [
    ...hiddenDirs.map(({ name }) => ({ name, children: [] })),
    ...hiddenFiles.map((name) => ({ name, children: [], isFile: true }) as TreeEntry),
  ]
  const roots = showHidden && atRoot ? [...hidden, ...pages] : pages
  const lines = [rootLabel]
  renderTree(roots, '', lines)
  return lines
}

function goHome(pathname: string): TerminalResult {
  if (pathname === routePaths.home) return { output: ['you are already home'], action: none }
  return { output: [], action: { type: TerminalActionType.navigate, path: routePaths.home } }
}

function changePage(pathArg: string | undefined, pathname: string): TerminalResult {
  if (!pathArg) return goHome(pathname)
  if (pathArg === '-') {
    return { output: [], action: { type: TerminalActionType.back } }
  }
  const hiddenDir = findHiddenDir(pathArg)
  if (hiddenDir) {
    return { output: [], action: { type: TerminalActionType.navigate, path: hiddenDir.path } }
  }
  const segments = toSegments(pathArg)
  if (segments && segments.length === 0) return goHome(pathname)
  if (!segments) {
    return fail('cd: already at the top level')
  }
  const linkFile = findLinkFile(segments)
  if (linkFile) {
    return {
      output: [`opening ${linkFile.url}…`],
      action: { type: TerminalActionType.openExternal, path: linkFile.url },
    }
  }
  const node = findPage(segments)
  if (!node) {
    return fail(`cd: ${pathArg}: no such page (try 'ls')`)
  }
  return { output: [], action: { type: TerminalActionType.navigate, path: node.path } }
}

function catFile(fileArg: string | undefined, ctx: TerminalContext): TerminalResult {
  if (!fileArg) {
    return fail('cat: missing file name')
  }
  if (fileArg === 'cv.pdf') {
    if (ctx.cvHref) {
      return { output: ['downloading cv.pdf…'], action: { type: TerminalActionType.downloadCv } }
    }
    return fail('cat: cv.pdf: no such file (yet)')
  }
  if (fileArg === HIDDEN_FILE) {
    return { output: ['You just lost the game.'], action: none }
  }
  if (fileArg === CHEATS_FILE) {
    return { output: cheatSheet(), action: none, art: true }
  }
  if (fileArg === RICKROLL_FILE) {
    return {
      output: [`opening ${RICKROLL_FILE}…`],
      action: { type: TerminalActionType.openExternal, path: RICKROLL_URL },
    }
  }
  if (fileArg === EYEBROW_FILE) {
    return {
      output: [`the header's next line. write it: echo [text] > ${EYEBROW_FILE}`],
      action: none,
    }
  }
  const hiddenDir = findHiddenDir(fileArg)
  if (hiddenDir) return { output: [routesMeta[hiddenDir.meta].description], action: none }
  // Catting a page prints its one-line description — the same one search engines see.
  const segments = toSegments(fileArg)
  const page = segments && segments.length > 0 ? findPage(segments) : null
  const description = page ? routesMeta[page.path]?.description : undefined
  if (description) {
    return { output: [description], action: none }
  }
  // A link file reads as its blurb, and tells you the command that follows it.
  const linkFile = segments ? findLinkFile(segments) : null
  if (linkFile) {
    return {
      output: [linkFile.blurb, `${linkFile.url} · open it with: cd ${fileArg}`],
      action: none,
    }
  }
  return fail(`cat: ${fileArg}: no such file`)
}

// Every spelling of "delete everything" — cwd is always the site root, so '.', '*', and '~'
// forms all point at the same thing '/' does.
const nukeTargets = ['/', '/*', '.', './', './*', '*', '~', '~/', '~/*']

function removeFile(args: string[]): TerminalResult {
  const flags = args.filter((arg) => arg.startsWith('-'))
  const target = args.find((arg) => !arg.startsWith('-'))
  const recursive = flags.some((flag) => /^-[rf]+$/.test(flag) && flag.includes('r'))
  if (target && nukeTargets.includes(target) && recursive) {
    return {
      output: [`removing ${target}…`],
      action: { type: TerminalActionType.navigate, path: RM_CRASH_PATH },
    }
  }
  if (!target) {
    return fail('rm: missing file name')
  }
  return fail(`rm: cannot remove '${target}': this site is read-only`)
}

function brew(args: string[]): TerminalResult {
  switch (args.join(' ').toLowerCase()) {
    case 'coffee':
      return {
        output: [TEAPOT_ERROR],
        action: { type: TerminalActionType.navigate, path: routePaths.coffee },
      }
    case 'tea':
      return { output: ["Now you're talking. Give it five minutes."], action: none }
    case '':
      return fail('brew: brew what?')
    default:
      return fail(`brew: I can't brew ${args.join(' ')}, I'm a teapot`)
  }
}

function top(processes: Process[]): string[] {
  const total = processes.reduce((sum, { cpu }) => sum + cpu, 0)
  return [
    `${pluralize(processes.length, 'process', 'processes')} running, ${total.toFixed(1)}% CPU`,
    '',
    ' PID  COMMAND       %CPU',
    ...processes.map(
      ({ pid, name, cpu }) =>
        `${String(pid).padStart(4)}  ${name.padEnd(12)}${cpu.toFixed(1).padStart(6)}`
    ),
    '',
    'kill [pid] stops one. Reload the page to get it back.',
  ]
}

function kill(command: string, args: string[], running: Process[]): TerminalResult {
  const target = args.find((arg) => !arg.startsWith('-'))
  if (!target) return fail(`usage: ${command} [pid or name]`)
  const name = findProcess(target)
  if (!name || !running.some((process) => process.name === name)) {
    return fail(`${command}: ${target}: no such process`)
  }
  if (name === INIT) return fail(`${command}: ${target}: operation not permitted. Nice try.`)
  return {
    output: [`killed ${name}`],
    action: { type: TerminalActionType.kill, process: name },
  }
}

function git([subcommand, ...args]: string[]): TerminalResult {
  const target = args.find((arg) => !arg.startsWith('-'))
  const print = (output: string[]): TerminalResult => ({ output, action: none, art: true })
  switch (subcommand) {
    case 'log':
      return print(gitLog(args.includes('--oneline')))
    case 'show': {
      const shown = gitShow(target)
      return shown ? print(shown) : fail(`fatal: bad revision '${target}'`)
    }
    case 'blame': {
      const blamed = gitBlame(target)
      return blamed ? print(blamed) : fail(`fatal: no such path '${target}' in HEAD`)
    }
    case 'status':
      return { output: ['On branch main', 'nothing to commit, working tree clean'], action: none }
    case undefined:
      return fail('usage: git [log | show | blame | status]')
    default:
      return fail(`git: '${subcommand}' is not a git command. Try 'git log'.`)
  }
}

function loadShedding(stageArg: string | undefined, isFunMode: boolean): TerminalResult {
  if (!isFunMode) return refuse(Cheat.eskom)
  const stage = stageArg === undefined ? DEFAULT_STAGE : Number(stageArg)
  if (!Number.isInteger(stage) || stage < 0 || stage > MAX_STAGE) {
    return fail(`loadshedding: stages go from 1 to ${MAX_STAGE}. Stage 0 returns the power`)
  }
  return {
    output: [stageReply(stage)],
    action: { type: TerminalActionType.loadShedding, stage },
  }
}

/** What a console answers to a code. `wasOn` is whether this one switches it off. */
export function cheatReply(cheat: Cheat, wasOn: boolean): string {
  if (cheat === Cheat.eskom) return stageReply(wasOn ? 0 : DEFAULT_STAGE)
  return wasOn ? 'cheat deactivated' : 'cheat activated'
}

const SITE_HOST = new URL(SITE_URL).host

/** Reads an address the way curl does: the scheme is optional, and `www.` is the same site. */
function parseAddress(address: string): { host: string; path: string } {
  const [, host, path = ''] = /^(?:https?:\/\/)?([^/?#]*)([^?#]*)/i.exec(address) ?? []
  return {
    host: (host ?? '').toLowerCase().replace(/^www\./, ''),
    path: path.replace(/\/+$/, '') || routePaths.home,
  }
}

function curl(args: string[]): TerminalResult {
  const address = args.find((arg) => !arg.startsWith('-'))
  if (!address) return fail('curl: (2) no URL specified')
  const { host, path } = parseAddress(address)
  if (host !== SITE_HOST) return fail(`curl: (6) Could not resolve host: ${host}`)
  if (path === routePaths.home) return { output: plainCurlCard(), action: none, art: true }
  if (path === routePaths.coffee) return { output: [TEAPOT_ERROR], action: none }
  if (!browsableRoutePaths.includes(path)) {
    return fail('curl: (22) The requested URL returned error: 404')
  }
  const { title, description } = routesMeta[path]
  return {
    output: [`<title>${title}</title>`, `<meta name="description" content="${description}" />`],
    action: none,
  }
}

export function execute(rawInput: string, ctx: TerminalContext): TerminalResult {
  const tokens = rawInput.trim().split(/\s+/)
  const [command, ...args] = tokens
  if (!command) return { output: [], action: none }

  if (SANDWICH_REQUEST.test(tokens.join(' '))) {
    return { output: ['What? Make it yourself.'], action: none }
  }

  const dadIntro = DAD_INTRO.exec(rawInput.trim())
  if (dadIntro) return { output: [dadGreeting(dadIntro[1], ctx.isFunMode)], action: none }

  const cheat = cheatForCode(rawInput)
  if (cheat) {
    if (!ctx.isFunMode) return refuse(cheat)
    return {
      output: [cheatReply(cheat, ctx.isCheatOn(cheat))],
      action: { type: TerminalActionType.cheat, cheat },
    }
  }

  switch (command) {
    case TerminalCommand.help:
      return { output: HELP_LINES, action: none }
    case TerminalCommand.ls: {
      const pathArg = args.find((arg) => !arg.startsWith('-'))
      // -R is ls's spelling of the tree view.
      return {
        output: hasFlag(args, 'R')
          ? treePages(hasFlag(args, 'a'), pathArg ? { pathArg, cmd: 'ls' } : undefined)
          : listPages(pathArg, hasFlag(args, 'a')),
        action: none,
        failed: isMissingPage(pathArg),
      }
    }
    case TerminalCommand.tree: {
      const pathArg = args.find((arg) => !arg.startsWith('-'))
      return {
        output: treePages(hasFlag(args, 'a'), pathArg ? { pathArg, cmd: 'tree' } : undefined),
        action: none,
        failed: isMissingPage(pathArg),
      }
    }
    case TerminalCommand.cd:
    case TerminalCommand.open:
    case TerminalCommand.goto:
      return changePage(args[0], ctx.pathname)
    case TerminalCommand.pwd:
      return {
        output: [ctx.pathname === routePaths.home ? '~ - the home page' : `~${ctx.pathname}`],
        action: none,
      }
    case TerminalCommand.joke:
      if (!ctx.isAlive(ProcessName.dadJokes)) {
        return fail("joke: dad-jokes isn't running. I wonder who did that.")
      }
      return { output: [ctx.pickJoke()], action: none }
    case TerminalCommand.clear:
      return { output: [], action: { type: TerminalActionType.clear } }
    case TerminalCommand.exit:
      return { output: [], action: { type: TerminalActionType.exit } }
    case TerminalCommand.whoami:
      return {
        output: [
          ctx.isFunMode
            ? 'Brent Butkow - full-snack engineer'
            : 'Brent Butkow - full-stack engineer',
        ],
        action: none,
      }
    case TerminalCommand.sudo:
      return SANDWICH_REQUEST.test(args.join(' '))
        ? { output: ['Okay.'], action: none }
        : fail('you are not in the sudoers file. This incident will be reported.')
    case TerminalCommand.fun:
      return {
        output: [ctx.isFunMode ? 'Back to business.' : 'Fun mode on. Things may wobble.'],
        action: { type: TerminalActionType.toggleFun },
      }
    case TerminalCommand.cat:
      return catFile(args[0], ctx)
    case TerminalCommand.rm:
      return removeFile(args)
    case TerminalCommand.echo: {
      const redirect = args.findIndex((arg) => arg.startsWith('>'))
      if (redirect === -1) return { output: [args.join(' ')], action: none }
      const target = args[redirect] === '>' ? args[redirect + 1] : args[redirect].slice(1)
      const text = args.slice(0, redirect).join(' ')
      if (!target) return fail('echo: missing redirect target')
      if (target !== EYEBROW_FILE) {
        return fail(`echo: cannot write to '${target}': this site is read-only`)
      }
      if (!text) return fail('echo: nothing to write')
      return { output: [], action: { type: TerminalActionType.setEyebrow, text } }
    }
    case TerminalCommand.sl:
      // The classic ls typo — a steam locomotive chugs across the log.
      return { output: [], action: { type: TerminalActionType.animate, text: STEAM_LOCOMOTIVE } }
    case TerminalCommand.cowsay:
      return { output: cowsay(args.join(' ')).split('\n'), action: none, art: true }
    case TerminalCommand.fullscreen:
    case TerminalCommand.fs:
      return { output: [], action: { type: TerminalActionType.toggleFullscreen } }
    case TerminalCommand.cmatrix:
    case TerminalCommand.matrix:
      return { output: [], action: { type: TerminalActionType.matrix } }
    case TerminalCommand.screensaver:
      return { output: [], action: { type: TerminalActionType.screensaver } }
    case TerminalCommand.doom:
      return { output: [], action: { type: TerminalActionType.maze } }
    case TerminalCommand.explode:
      return { output: [], action: { type: TerminalActionType.explode } }
    case TerminalCommand.grapple:
      return { output: [], action: { type: TerminalActionType.grapple } }
    case TerminalCommand.brew:
      return brew(args)
    case TerminalCommand.curl:
      return curl(args)
    case TerminalCommand.top:
      return { output: top(ctx.listProcesses()), action: none, art: true }
    case TerminalCommand.kill:
    case TerminalCommand.killall:
    case TerminalCommand.pkill:
      return kill(command, args, ctx.listProcesses())
    case TerminalCommand.git:
      return git(args)
    case TerminalCommand.loadshedding:
      return loadShedding(args[0], ctx.isFunMode)
    case TerminalCommand.try:
      // Pays off the input placeholder — typing `try 'help'` literally instead of `help`.
      if (args.join(' ').replace(/['"]/g, '') === 'help') {
        return { output: ['real funny.'], action: none }
      }
      return fail(`command not found: ${command} (try 'help')`)
    default:
      return fail(`command not found: ${command} (try 'help')`)
  }
}

const pathCommands: string[] = [
  TerminalCommand.cd,
  TerminalCommand.open,
  TerminalCommand.goto,
  TerminalCommand.ls,
  TerminalCommand.tree,
  TerminalCommand.cat,
]

// ls/tree take a directory to descend into, so only pages with children are worth completing —
// a leaf page still runs (`ls achievements`), it just isn't suggested.
const dirOnlyCommands: string[] = [TerminalCommand.ls, TerminalCommand.tree]

// Files cat can read at the root, offered alongside pages. Dotfiles stay out of suggestions
// until the typed partial starts with '.' — same convention as a real shell.
const catFiles = ['cv.pdf', ...hiddenFiles]

// `echo [text] > ` completes its one writable target — the `.eyebrow` queue. The redirect
// itself is the signal of intent, so the dotfile is offered even before a '.' is typed.
function echoRedirectCompletion(input: string): string[] {
  const gt = input.indexOf('>')
  if (gt === -1) return []
  const afterGt = input.slice(gt + 1)
  const typed = afterGt.replace(/^\s*/, '')
  if (typed.includes(' ') || !EYEBROW_FILE.startsWith(typed) || typed === EYEBROW_FILE) return []
  // Insert a space when nothing yet follows the '>', so it reads `> .eyebrow`, not `>.eyebrow`.
  const separator = afterGt === '' ? ' ' : ''
  return [input + separator + EYEBROW_FILE.slice(typed.length)]
}

// Full-input completions for the current text, best match first. In a chain, the last command is
// the one still being typed.
export function completions(input: string): string[] {
  const lastChain = input.lastIndexOf(CHAIN)
  if (lastChain === -1) return commandCompletions(input)
  const typed = input.slice(lastChain + CHAIN.length).trimStart()
  const before = input.slice(0, input.length - typed.length)
  return commandCompletions(typed).map((completion) => before + completion)
}

// Completing a page that has children appends '/' so the next Tab keeps digging.
function commandCompletions(input: string): string[] {
  if (input.trim() === '' || input !== input.trimStart()) return []
  const tokens = input.split(/\s+/)

  if (tokens.length === 1) {
    return publicCommands
      .filter((command) => command.startsWith(tokens[0]) && command !== tokens[0])
      .sort()
      .map((command) => `${command} `)
  }

  const [command, ...args] = tokens
  if (command === TerminalCommand.echo) return echoRedirectCompletion(input)

  const pathArg = args[args.length - 1]
  if (!pathCommands.includes(command) || pathArg.startsWith('-')) return []
  // These commands take a single path; an earlier non-flag arg means the line is already malformed.
  if (args.slice(0, -1).some((arg) => !arg.startsWith('-'))) return []

  // Split the arg at the last '/': everything before resolves as the parent, the tail is the
  // name still being typed — kept verbatim so '.' never silently vanishes into a match-all.
  const partial = pathArg === '~' ? '' : pathArg.slice(pathArg.lastIndexOf('/') + 1)
  const base = pathArg === '~' ? `${input}/` : input.slice(0, input.length - partial.length)
  const parentSegments = toSegments(pathArg.slice(0, pathArg.length - partial.length))
  if (!parentSegments) return []
  const parent = parentSegments.length === 0 ? null : findPage(parentSegments)
  const level = parentSegments.length === 0 ? terminalPages : (parent?.children ?? [])

  const dirsOnly = dirOnlyCommands.includes(command)
  const pageMatches = level
    .filter((page) => page.name.startsWith(partial) && page.name !== partial)
    .filter((page) => !dirsOnly || page.children.length > 0)
    .map((page) => `${base}${page.name}${page.children.length > 0 ? '/' : ''}`)

  const fileMatches =
    command === TerminalCommand.cat && parentSegments.length === 0
      ? catFiles
          .filter((name) => name.startsWith(partial) && name !== partial)
          .filter((name) => !name.startsWith('.') || partial.startsWith('.'))
          .map((name) => `${base}${name}`)
      : []

  // Link files complete for the commands that read or follow one, not for the folder commands.
  const linkMatches = dirsOnly
    ? []
    : linkFilesAt(parentSegments)
        .filter((file) => file.name.startsWith(partial) && file.name !== partial)
        .map((file) => `${base}${file.name}`)

  // The hidden folders complete for every path command (cd/ls/tree/cat), but stay buried: they're
  // offered only once you commit past the bare '.' (so `cd .`/`cat .` don't surface it, `.4` does).
  const hiddenDirMatches =
    parentSegments.length === 0 && partial.startsWith('.') && partial !== '.'
      ? hiddenDirs
          .filter(({ name }) => name.startsWith(partial) && name !== partial)
          .map(({ name }) => `${base}${name}`)
      : []

  return [...pageMatches, ...fileMatches, ...linkMatches, ...hiddenDirMatches].sort()
}
