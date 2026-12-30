import { describe, it, expect } from 'vitest'
import { completions, execute, TerminalActionType, TerminalContext } from './terminal-engine'
import { routePaths } from '../../../../routes/routes.paths'
import { browsableRoutePaths, routesMeta } from '../../../../routes/routes.meta'
import { plainCurlCard } from '../../../../curlCard/curl-card'
import {
  INIT,
  listProcesses,
  pidOf,
  processNames,
  ProcessName,
} from '../../../../processes/processes'
import { MAX_STAGE } from '../../../../loadShedding/load-shedding'
import { commits } from './git-log'
import { TEAPOT_ERROR } from '../../../Teapot/data'
import { projects } from '../../../Projects/data'
import { Cheat, cheatIds, cheats, refusalOf } from '../../../../cheats/cheat-codes'

const ctx: TerminalContext = {
  pathname: routePaths.home,
  isFunMode: false,
  cvHref: null,
  pickJoke: () => 'a joke',
  isCheatOn: () => false,
  listProcesses: () => listProcesses(false),
  isAlive: () => true,
}

const funCtx: TerminalContext = { ...ctx, isFunMode: true }

// The one project that lives on its own domain, hung off the projects page as a .url link file.
const linkProject = projects.find((project) => project.external)!
const linkFilePath = `projects/${linkProject.name.toLowerCase().replace(/\s+/g, '-')}.url`

describe('link files — a project on its own domain', () => {
  it('lists the link file beside the pages of the projects folder', () => {
    const output = execute('ls projects', ctx).output[0]
    expect(output).toContain('recall-radar/')
    expect(output).toContain(linkFilePath.replace('projects/', ''))
  })

  it('cat reads the project blurb and names the command that follows it', () => {
    const output = execute(`cat ${linkFilePath}`, ctx).output
    expect(output[0]).toBe(linkProject.blurb)
    expect(output[1]).toContain(linkProject.href)
  })

  it('cd follows the link file into a new tab rather than routing to a page', () => {
    const result = execute(`cd ${linkFilePath}`, ctx)
    expect(result.action).toEqual({
      type: TerminalActionType.openExternal,
      path: linkProject.href,
    })
  })

  it('completes the link file for cat and cd, but not for the folder commands', () => {
    expect(completions('cd projects/nimb')).toEqual([`cd ${linkFilePath}`])
    expect(completions('cat projects/nimb')).toEqual([`cat ${linkFilePath}`])
    expect(completions('ls projects/nimb')).toEqual([])
    expect(completions('tree projects/nimb')).toEqual([])
  })

  it('resolves the link file only inside its own folder', () => {
    const bareName = linkFilePath.replace('projects/', '')
    expect(execute(`cat ${bareName}`, ctx).output[0]).toMatch(/no such file/)
    expect(execute(`cd ${bareName}`, ctx).output[0]).toMatch(/no such page/)
  })
})

describe('execute — navigation commands', () => {
  it('cd navigates to a top-level page', () => {
    const result = execute('cd experience', ctx)
    expect(result.action).toEqual({
      type: TerminalActionType.navigate,
      path: routePaths.experience,
    })
    expect(result.output).toEqual([])
  })

  it('cd resolves nested and absolute paths', () => {
    expect(execute('cd fun-stuff/games/null-space', ctx).action.path).toBe(
      '/fun-stuff/games/null-space'
    )
    expect(execute('cd /projects/recall-radar', ctx).action.path).toBe(routePaths.recallRadar)
    expect(execute('cd ~/contact', ctx).action.path).toBe(routePaths.contact)
  })

  it('cd handles .. inside a path', () => {
    expect(execute('cd fun-stuff/../projects', ctx).action.path).toBe(routePaths.projects)
  })

  it('cd above the root stays put', () => {
    expect(execute('cd ..', ctx).output[0]).toMatch(/top level/)
  })

  it('cd with no argument or ~ reports already home', () => {
    expect(execute('cd', ctx).output[0]).toMatch(/already home/)
    expect(execute('cd ~', ctx).output[0]).toMatch(/already home/)
  })

  it('cd - goes back', () => {
    expect(execute('cd -', ctx).action.type).toBe(TerminalActionType.back)
  })

  it('cd rejects unknown pages', () => {
    const result = execute('cd narnia', ctx)
    expect(result.action.type).toBe(TerminalActionType.none)
    expect(result.output[0]).toMatch(/no such page/)
  })

  it('open and goto alias cd', () => {
    expect(execute('open contact', ctx).action.path).toBe(routePaths.contact)
    expect(execute('goto education', ctx).action.path).toBe(routePaths.education)
  })

  it('cd into the hidden folder (.404) walks to the 404 page immediately', () => {
    const result = execute('cd .404', ctx)
    expect(result.action.type).toBe(TerminalActionType.navigate)
    expect(result.action.path).toBe('/404')
    expect(result.output).toEqual([]) // empty output → no navigate delay
  })

  it('the coffee page is a hidden folder that works like .404', () => {
    expect(execute('cd .coffee', ctx)).toEqual({
      output: [],
      action: { type: TerminalActionType.navigate, path: routePaths.coffee },
    })
    expect(execute('ls .coffee', ctx).output).toEqual(['.coffee'])
    expect(execute('tree .coffee', ctx).output).toEqual(['.coffee/'])
    expect(execute('cat .coffee', ctx).output).toEqual([routesMeta[routePaths.coffee].description])
    expect(completions('cd .co')).toEqual(['cd .coffee'])
    expect(execute('cd coffee', ctx).failed).toBe(true)
    for (const command of ['ls', 'tree']) {
      expect(execute(command, ctx).output.join('\n')).not.toContain('coffee')
      expect(execute(`${command} -a`, ctx).output.join('\n')).toContain('.coffee/')
    }
  })

  it('goes home from any other page', () => {
    const elsewhere = { ...ctx, pathname: routePaths.contact }
    for (const command of ['cd', 'cd ~', 'cd /']) {
      expect(execute(command, elsewhere).action.path).toBe(routePaths.home)
    }
    expect(execute('pwd', elsewhere).output).toEqual([`~${routePaths.contact}`])
  })

  it('the dotless 404 is not a cd target', () => {
    const cd = execute('cd 404', ctx)
    expect(cd.action.type).toBe(TerminalActionType.none)
    expect(cd.output[0]).toMatch(/no such page/)
  })
})

describe('execute — ls', () => {
  it('lists every top-level page as a folder, with a trailing slash', () => {
    const listing = execute('ls', ctx).output[0]
    expect(listing).toContain('experience/') // leaf pages are folders too
    expect(listing).toContain('projects/')
    expect(listing).toContain('fun-stuff/')
    expect(listing).not.toContain('.the-game')
  })

  it('lists a nested level by path, still slashed', () => {
    const listing = execute('ls fun-stuff/games', ctx).output[0]
    expect(listing).toContain('null-space/')
    expect(listing).toContain('pixel-world-simulator/')
  })

  it('rejects unknown paths', () => {
    expect(execute('ls narnia', ctx).output[0]).toMatch(/no such page/)
  })

  it('-a reveals the hidden dotfiles and the .404/ folder', () => {
    const listing = execute('ls -a', ctx).output[0]
    expect(listing).toContain('.the-game')
    expect(listing).toContain('.404/') // the folder keeps its slash; the dotfiles do not
    expect(listing).not.toContain('.404 ') // never shown slashless
    expect(execute('cat .the-game', ctx).output[0]).toBe('You just lost the game.')
  })

  it('listing the hidden folder echoes its name; the dotless 404 is not a folder', () => {
    expect(execute('ls .404', ctx).output[0]).toBe('.404')
    expect(execute('ls 404', ctx).output[0]).toMatch(/no such page/)
  })
})

describe('execute — tree', () => {
  it('draws the full nested structure with branch glyphs, every page a folder', () => {
    const output = execute('tree', ctx).output
    expect(output[0]).toBe('.')
    expect(output).toContain('├── projects/')
    expect(output).toContain('│   ├── recall-radar/') // leaf page, still a folder
    expect(output).toContain('│   └── nimble-toolbox.url') // link file, rendered bare
    expect(output).toContain('│   ├── games/')
    expect(output).toContain('│   │   ├── null-space/')
    expect(output).toContain('│   │   ├── pixel-world-simulator/')
    expect(output).toContain('│   │   ├── 4x4x4-tic-tac-toe/')
    expect(output).toContain('│   │   └── othello/')
    expect(output).toContain('└── contact/')
  })

  it('covers every page exactly once', () => {
    const output = execute('tree', ctx).output.join('\n')
    for (const name of ['experience', 'education', 'achievements', 'ascii-art', 'gulag-sort']) {
      expect(output).toContain(name)
    }
  })

  it('browses every page the site says it has, so a new page cannot be forgotten', () => {
    // The filesystem is derived from the meta table rather than a list kept by hand. It was kept by hand
    // once, and the pixel world shipped missing from it.
    const output = execute('tree', ctx).output.join('\n')

    for (const path of browsableRoutePaths) {
      const leaf = path.split('/').filter(Boolean).pop()
      if (leaf === undefined) continue // home, which is the root the tree is drawn from
      expect(output, `tree is missing ${path}`).toContain(leaf)
    }
  })

  it('-a adds the hidden dotfiles (bare) and the .404/ folder; ls -R is an alias', () => {
    const bare = execute('tree', ctx).output.join('\n')
    expect(bare).not.toContain('.the-game')
    expect(bare).not.toContain('.404')
    const withHidden = execute('tree -a', ctx).output.join('\n')
    expect(withHidden).toContain('.the-game') // a file — no trailing slash
    expect(withHidden).toContain('.404/') // a folder — keeps its slash
    expect(execute('ls -R', ctx).output).toEqual(execute('tree', ctx).output)
    expect(execute('ls -aR', ctx).output).toEqual(execute('tree -a', ctx).output)
  })

  it('scoping the tree to the hidden folder prints just the empty folder', () => {
    expect(execute('tree .404', ctx).output).toEqual(['.404/'])
    expect(execute('ls -R .404', ctx).output).toEqual(['.404/'])
    expect(execute('ls -R 404', ctx).output[0]).toMatch(/no such page/) // dotless is not a folder
  })

  it('is Tab-completable and listed in help', () => {
    expect(completions('tr')).toEqual(['tree '])
    expect(execute('help', ctx).output.join('\n')).toContain('tree')
  })

  it('scopes to a subtree when given a page arg', () => {
    const output = execute('ls -R projects', ctx).output
    expect(output[0]).toBe('projects/')
    expect(output.join('\n')).toContain('recall-radar')
    expect(output.join('\n')).not.toContain('contact')
  })

  it('reports a missing page for a bad subtree arg', () => {
    expect(execute('ls -R narnia', ctx).output[0]).toMatch(/no such page/)
  })

  it('keeps hidden entries at root, never inside a scoped listing (-a)', () => {
    const scopedTree = execute('ls -R fun-stuff -a', ctx).output.join('\n')
    expect(scopedTree).not.toContain('.the-game')
    expect(scopedTree).not.toContain('.homework')
    expect(scopedTree).not.toContain('.eyebrow')
    expect(scopedTree).not.toContain('.404')

    const scopedList = execute('ls fun-stuff -a', ctx).output[0]
    expect(scopedList).not.toContain('.the-game')
    expect(scopedList).not.toContain('.404')

    // Root listings still reveal them.
    expect(execute('ls -R -a', ctx).output.join('\n')).toContain('.the-game')
    expect(execute('ls -a', ctx).output[0]).toContain('.the-game')
  })
})

describe('execute — easter eggs and misc', () => {
  it('help lists the public commands', () => {
    const output = execute('help', ctx).output.join('\n')
    for (const command of ['help', 'ls', 'cd', 'cat', 'joke', 'clear', 'exit']) {
      expect(output).toContain(command)
    }
  })

  it('pwd still works but is kept out of help and Tab completion', () => {
    expect(execute('pwd', ctx).output[0]).toBe('~ - the home page')
    expect(execute('help', ctx).output.join('\n')).not.toContain('pwd')
    expect(completions('pw')).toEqual([])
  })

  it('whoami answer depends on the mode', () => {
    expect(execute('whoami', ctx).output[0]).toBe('Brent Butkow - full-stack engineer')
    expect(execute('whoami', funCtx).output[0]).toBe('Brent Butkow - full-snack engineer')
  })

  it('sudo make-me-a-sandwich complies; anything else gets reported', () => {
    expect(execute('sudo make-me-a-sandwich', ctx).output[0]).toBe('Okay.')
    expect(execute('sudo make me a sandwich', ctx).output[0]).toBe('Okay.')
    expect(execute('sudo reboot', ctx).output[0]).toMatch(/not in the sudoers file/)
  })

  it("I'm [x] gets the dad joke, whatever the apostrophe", () => {
    expect(execute("I'm hungry", ctx).output[0]).toBe("Hi Hungry, I'm Brent.")
    expect(execute('im hungry', ctx).output[0]).toBe("Hi Hungry, I'm Brent.")
    expect(execute('I’m tired.', ctx).output[0]).toBe("Hi Tired, I'm Brent.")
    expect(execute('i am  a teapot!', ctx).output[0]).toBe("Hi A teapot, I'm Brent.")
    expect(execute("I'm hungry", funCtx).output[0]).toBe("Hi Hungry, I'm the terminal!")
  })

  it("I'm Brent gets corrected", () => {
    expect(execute("I'm brent", ctx).output[0]).toBe("No you're not. I'm Brent.")
  })

  it('a bare "im" is not an introduction', () => {
    expect(execute('im', ctx).output[0]).toContain('command not found')
  })

  it('make-me-a-sandwich without sudo gets the xkcd setup line', () => {
    expect(execute('make-me-a-sandwich', ctx).output[0]).toBe('What? Make it yourself.')
    expect(execute('make me a sandwich', ctx).output[0]).toBe('What? Make it yourself.')
    expect(execute('make me a coffee', ctx).output[0]).toMatch(/command not found/)
  })

  it('fun toggles the mode with a message for the new state', () => {
    const turningOn = execute('fun', ctx)
    expect(turningOn.action.type).toBe(TerminalActionType.toggleFun)
    expect(turningOn.output[0]).toMatch(/on/i)
    expect(execute('fun', funCtx).output[0]).toBe('Back to business.')
  })

  it('cat on a page prints its route description', () => {
    expect(execute('cat education', ctx).output[0]).toBe(
      routesMeta[routePaths.education].description
    )
    expect(execute('cat fun-stuff/games/null-space', ctx).output[0]).toContain('space-defence')
    expect(execute('cat projects', ctx).output[0]).toContain('Recall Radar')
  })

  it('cat on the hidden folder prints the 404 route description, like any page', () => {
    expect(execute('cat .404', ctx).output[0]).toBe(routesMeta[routePaths.notFound].description)
    expect(execute('cat 404', ctx).output[0]).toMatch(/no such file/) // dotless is not the folder
  })

  it('cat on the hidden homework file opens the video externally', () => {
    const result = execute('cat .homework', ctx)
    expect(result.action.type).toBe(TerminalActionType.openExternal)
    expect(result.action.path).toContain('youtube.com')
    expect(execute('ls -a', ctx).output[0]).toContain('.homework')
    expect(execute('tree -a', ctx).output.join('\n')).toContain('.homework')
  })

  it('cat cv.pdf downloads when published, jokes when not', () => {
    expect(execute('cat cv.pdf', ctx).output[0]).toMatch(/yet/)
    expect(execute('cat cv.pdf', ctx).action.type).toBe(TerminalActionType.none)
    const published = execute('cat cv.pdf', { ...ctx, cvHref: '/cv.pdf' })
    expect(published.action.type).toBe(TerminalActionType.downloadCv)
  })

  it('rm -rf / navigates to a page that no longer exists', () => {
    const result = execute('rm -rf /', ctx)
    expect(result.action.type).toBe(TerminalActionType.navigate)
    expect(result.output.length).toBeGreaterThan(0)
  })

  it('every delete-everything spelling gets the same payoff', () => {
    for (const raw of ['rm -rf ./*', 'rm -rf .', 'rm -rf *', 'rm -rf ~', 'rm -rf /*', 'rm -r ~/']) {
      expect(execute(raw, ctx).action.type, raw).toBe(TerminalActionType.navigate)
    }
  })

  it('a bare 404 is not a command', () => {
    const result = execute('404', ctx)
    expect(result.action.type).toBe(TerminalActionType.none)
    expect(result.output[0]).toMatch(/command not found/)
  })

  it('rm without the recursive flag is refused even on /', () => {
    expect(execute('rm /', ctx).output[0]).toMatch(/read-only/)
    expect(execute('rm -f .', ctx).output[0]).toMatch(/read-only/)
  })

  it('rm on anything else is refused', () => {
    expect(execute('rm homework', ctx).output[0]).toMatch(/read-only/)
    expect(execute('rm -rf homework', ctx).output[0]).toMatch(/read-only/)
  })

  it('joke defers to the provided picker', () => {
    expect(execute('joke', ctx).output[0]).toBe('a joke')
  })

  it('echo echoes, clear clears, exit exits', () => {
    expect(execute('echo hello there', ctx).output[0]).toBe('hello there')
    expect(execute('clear', ctx).action.type).toBe(TerminalActionType.clear)
    expect(execute('exit', ctx).action.type).toBe(TerminalActionType.exit)
  })

  it('unknown commands point at help', () => {
    expect(execute('dance', ctx).output[0]).toBe("command not found: dance (try 'help')")
  })

  it('echo redirected to .eyebrow queues the text, silently like a real shell', () => {
    const result = execute('echo snack time > .eyebrow', ctx)
    expect(result.action).toEqual({ type: TerminalActionType.setEyebrow, text: 'snack time' })
    expect(result.output).toEqual([])
    expect(execute('echo hi >.eyebrow', ctx).action.type).toBe(TerminalActionType.setEyebrow)
  })

  it('echo redirection is refused everywhere else', () => {
    expect(execute('echo hi > /etc/passwd', ctx).output[0]).toMatch(/read-only/)
    expect(execute('echo hi >', ctx).output[0]).toMatch(/missing redirect target/)
    expect(execute('echo > .eyebrow', ctx).output[0]).toMatch(/nothing to write/)
  })

  it('cat .eyebrow explains the write', () => {
    expect(execute('cat .eyebrow', ctx).output[0]).toContain('echo [text] > .eyebrow')
    expect(execute('ls -a', ctx).output[0]).toContain('.eyebrow')
  })

  it('cowsay returns the bubble and cow as art', () => {
    const result = execute('cowsay moo', ctx)
    expect(result.art).toBe(true)
    expect(result.output.join('\n')).toContain('< moo >')
    expect(result.output.join('\n')).toContain('^__^')
  })

  it('cowsay with no message defaults to moo', () => {
    expect(execute('cowsay', ctx).output.join('\n')).toContain('< moo >')
  })

  it('sl triggers the train animation carrying the sprite', () => {
    const result = execute('sl', ctx)
    expect(result.action.type).toBe(TerminalActionType.animate)
    expect(result.action.text).toContain('====')
  })

  it('fullscreen and fs toggle the mode; cmatrix and matrix start the rain', () => {
    expect(execute('fs', ctx).action.type).toBe(TerminalActionType.toggleFullscreen)
    expect(execute('fullscreen', ctx).action.type).toBe(TerminalActionType.toggleFullscreen)
    expect(execute('cmatrix', ctx).action.type).toBe(TerminalActionType.matrix)
    expect(execute('matrix', ctx).action.type).toBe(TerminalActionType.matrix)
  })

  it("typing the placeholder try 'help' literally gets called out", () => {
    expect(execute("try 'help'", ctx).output[0]).toBe('real funny.')
    expect(execute('try help', ctx).output[0]).toBe('real funny.')
    expect(execute('try harder', ctx).output[0]).toBe("command not found: try (try 'help')")
  })
})

describe('brew', () => {
  it('coffee gets the teapot error, then its page', () => {
    const result = execute('brew coffee', ctx)
    expect(result.output).toEqual([TEAPOT_ERROR])
    expect(result.action).toEqual({ type: TerminalActionType.navigate, path: routePaths.coffee })
  })

  it('tea works, and anything else fails by name', () => {
    expect(execute('brew tea', ctx).failed).toBeFalsy()
    expect(execute('brew install node', ctx)).toMatchObject({ failed: true })
    expect(execute('brew install node', ctx).output[0]).toContain('install node')
    expect(execute('brew', ctx).failed).toBe(true)
  })
})

describe('completions', () => {
  it('completes command names with a trailing space', () => {
    expect(completions('he')).toEqual(['help '])
  })

  it('does not advertise easter-egg commands', () => {
    expect(completions('sud')).toEqual([])
    expect(completions('who')).toEqual([])
  })

  it('completes top-level page names, marking parents with a slash', () => {
    expect(completions('cd exp')).toEqual(['cd experience'])
    expect(completions('cd pro')).toEqual(['cd projects/'])
  })

  it('completes nested paths so repeated Tab digs deeper', () => {
    expect(completions('cd fun-stuff/ga')).toEqual(['cd fun-stuff/games/'])
    expect(completions('cd fun-stuff/games/n')).toEqual(['cd fun-stuff/games/null-space'])
  })

  it('lists every game when the games directory itself is the prefix', () => {
    // A Tab at the directory offers every game, sorted, rather than silently one of them.
    expect(completions('cd fun-stuff/games/')).toEqual([
      'cd fun-stuff/games/4x4x4-tic-tac-toe',
      'cd fun-stuff/games/null-space',
      'cd fun-stuff/games/othello',
      'cd fun-stuff/games/pixel-world-simulator',
    ])
  })

  it('returns every match sorted for ambiguous prefixes', () => {
    expect(completions('cd e')).toEqual(['cd education', 'cd experience'])
  })

  it('offers nothing for unknown parents, empty input, or flags', () => {
    expect(completions('cd narnia/x')).toEqual([])
    expect(completions('')).toEqual([])
    expect(completions('ls -')).toEqual([])
  })

  // Guards the '.' partial — it used to vanish during path resolution, so 'cd .' matched every
  // page and Tab produced broken paths like 'cd .achievements'.
  it('a bare dot never completes to a page for cd', () => {
    expect(completions('cd .')).toEqual([])
    expect(completions('cd fun-stuff/.')).toEqual([])
  })

  it('offers nothing once a path command already has an earlier argument', () => {
    expect(completions('cd test a')).toEqual([])
    expect(completions('cat foo bar')).toEqual([])
    // Flags before the path are fine — only earlier non-flag args disqualify it.
    expect(completions('ls -a fun')).toEqual(['ls -a fun-stuff/'])
  })

  it('ls and tree complete only directories, digging into nested ones', () => {
    expect(completions('ls pro')).toEqual(['ls projects/'])
    expect(completions('tree pro')).toEqual(['tree projects/'])
    expect(completions('tree fun-stuff/')).toEqual(['tree fun-stuff/games/'])
  })

  it('ls and tree skip leaf pages, which still run without a suggestion', () => {
    // 'achievements' is a leaf — allowed to list, but not offered as a completion.
    expect(completions('ls ach')).toEqual([])
    expect(completions('tree ach')).toEqual([])
    expect(completions('ls projects/')).toEqual([])
  })

  it('cat completes pages and digs into them like cd', () => {
    expect(completions('cat proj')).toEqual(['cat projects/'])
    expect(completions('cat projects/')).toEqual([
      'cat projects/nimble-toolbox.url',
      'cat projects/recall-radar',
    ])
  })

  it('cat completes its root files, hiding dotfiles until a dot is typed', () => {
    expect(completions('cat c')).toEqual(['cat contact', 'cat cv.pdf'])
    expect(completions('cat .')).toEqual([
      'cat .cheats',
      'cat .eyebrow',
      'cat .homework',
      'cat .the-game',
    ])
    expect(completions('cat ')).not.toContain('cat .the-game')
  })

  it('every path command completes the hidden folder once you commit past the bare dot', () => {
    expect(completions('cat .4')).toEqual(['cat .404'])
    expect(completions('cd .4')).toEqual(['cd .404'])
    expect(completions('ls .4')).toEqual(['ls .404'])
    expect(completions('tree .40')).toEqual(['tree .404'])
    // The bare dot stays buried (cat still lists only its dotfiles; cd surfaces nothing).
    expect(completions('cat .')).not.toContain('cat .404')
    expect(completions('cd .')).toEqual([])
    // And never without a leading dot.
    expect(completions('cd ')).not.toContain('cd .404')
  })

  it('cat itself Tab-completes as a command', () => {
    expect(completions('ca')).toEqual(['cat '])
  })

  it('echo completes .eyebrow once a redirect is typed, keeping the input a prefix', () => {
    expect(completions('echo cheese > .ey')).toEqual(['echo cheese > .eyebrow'])
    expect(completions('echo cheese > ')).toEqual(['echo cheese > .eyebrow'])
    // A bare '>' gains a space so it reads `> .eyebrow`, still a clean prefix of the input.
    expect(completions('echo cheese >')).toEqual(['echo cheese > .eyebrow'])
    // Only a self-attached partial stays attached — the sole way to keep the prefix intact.
    expect(completions('echo cheese >.ey')).toEqual(['echo cheese >.eyebrow'])
  })

  it('echo suggests nothing without a redirect, when done, or for a wrong target', () => {
    expect(completions('echo cheese')).toEqual([])
    expect(completions('echo cheese > .eyebrow')).toEqual([])
    expect(completions('echo cheese > wrong')).toEqual([])
  })
})

describe('chained commands', () => {
  it('completes the command being typed and keeps the ones before it', () => {
    expect(completions('joke && he')).toEqual(['joke && help '])
    expect(completions('joke &&he')).toEqual(['joke &&help '])
    expect(completions('joke && ')).toEqual([])
  })

  it.each([
    'dance',
    'ls nowhere',
    'tree nowhere',
    'cd nowhere',
    'cat nowhere',
    'rm joke',
    'sudo ls',
  ])('%s fails, which stops a chain', (line) => expect(execute(line, ctx).failed).toBe(true))

  it.each(['help', 'ls', 'ls .404', 'tree fun-stuff', 'cd ~', 'joke', 'echo hi'])(
    '%s works, which lets a chain go on',
    (line) => expect(execute(line, ctx).failed).toBeFalsy()
  )
})

describe('cheat codes', () => {
  it('runs a code in any case', () => {
    expect(execute(cheats[Cheat.hesoyam].code.toLowerCase(), funCtx).action).toEqual({
      type: TerminalActionType.cheat,
      cheat: Cheat.hesoyam,
    })
  })

  it('turns every code down in Professional mode', () => {
    for (const id of cheatIds) {
      expect(execute(cheats[id].code, ctx)).toEqual({
        output: [refusalOf(id).text],
        action: { type: TerminalActionType.none },
        offersFun: true,
        failed: true,
      })
    }
  })

  it('says whether a code switched its cheat on or off', () => {
    const { code } = cheats[Cheat.rocketman]
    expect(execute(code, funCtx).output).toEqual(['cheat activated'])
    expect(execute(code, { ...funCtx, isCheatOn: () => true }).output).toEqual([
      'cheat deactivated',
    ])
  })

  it('cat .cheats prints every cheat on a page with its corner torn off', () => {
    const { output, art } = execute('cat .cheats', ctx)
    expect(art).toBe(true)
    for (const id of cheatIds) expect(output.join('\n')).toContain(cheats[id].effect)
    // Every line runs the full width until the tear, which slants in over the last two.
    const widths = output.map((line) => line.length)
    expect(new Set(widths.slice(0, -2)).size).toBe(1)
    const [full, upper, lower] = widths.slice(-3)
    expect(upper).toBeLessThan(full)
    expect(lower).toBe(upper - 1)
    expect(output.join('\n')).toContain(cheats[Cheat.hesoyam].code)
  })

  it('lists the clue file with the hidden files', () => {
    expect(execute('ls -a', ctx).output[0]).toContain('.cheats')
    expect(execute('ls', ctx).output[0]).not.toContain('.cheats')
  })
})

describe('curl', () => {
  it.each([
    'brentbutkow.me',
    '-L brentbutkow.me',
    'http://brentbutkow.me',
    'https://www.brentbutkow.me/',
    '-sL HTTPS://BrentButkow.me',
  ])('prints the card the real curl gets (%s)', (args) => {
    const result = execute(`curl ${args}`, ctx)
    expect(result.output).toEqual(plainCurlCard())
    expect(result.art).toBe(true)
  })

  it('gets a 418 from the coffee page', () => {
    for (const address of ['brentbutkow.me/coffee', 'https://brentbutkow.me/coffee/']) {
      expect(execute(`curl ${address}`, ctx).output).toEqual([TEAPOT_ERROR])
    }
  })

  it('reads the title of any other page, and fails on one that is not there', () => {
    const { title } = routesMeta[routePaths.contact]
    expect(execute('curl brentbutkow.me/contact', ctx).output[0]).toContain(title)
    expect(execute('curl brentbutkow.me/narnia', ctx).failed).toBe(true)
  })

  it('fails for every other host, and for none', () => {
    const result = execute('curl https://example.com/coffee', ctx)
    expect(result.output).toEqual(['curl: (6) Could not resolve host: example.com'])
    expect(result.failed).toBe(true)
    expect(execute('curl brentbutkow.me.evil.com', ctx).failed).toBe(true)
    expect(execute('curl -L', ctx).failed).toBe(true)
  })
})

describe('top and kill', () => {
  it('lists every running part of the site with its number', () => {
    const output = execute('top', ctx).output.join('\n')
    for (const { pid, name } of listProcesses(false)) expect(output).toContain(`${pid}  ${name}`)
    expect(output).not.toContain(ProcessName.glyphField) // only drawn in Fun mode
  })

  it('kills by number or name, whatever the flags', () => {
    const expected = { type: TerminalActionType.kill, process: ProcessName.navbar }
    for (const command of [
      `kill ${pidOf(ProcessName.navbar)}`,
      'kill -9 navbar',
      'killall navbar',
    ]) {
      expect(execute(command, ctx).action).toEqual(expected)
    }
  })

  it('refuses the process everything depends on, and any that is not running', () => {
    for (const target of [INIT, pidOf(INIT), 99999, ProcessName.glyphField, '']) {
      const result = execute(`kill ${target}`, ctx)
      expect(result.failed).toBe(true)
      expect(result.action.type).toBe(TerminalActionType.none)
    }
  })

  it('tells no jokes once they are killed, but tells them in Professional, where they are not listed', () => {
    expect(execute('joke', { ...ctx, isAlive: () => false }).failed).toBe(true)
    expect(execute('top', ctx).output.join('\n')).not.toContain(ProcessName.dadJokes)
    expect(execute('joke', ctx).output).toEqual(['a joke'])
  })

  it('gives every process a number of its own', () => {
    expect(new Set(processNames.map(pidOf)).size).toBe(processNames.length)
  })
})

describe('git', () => {
  it('logs every commit, newest first', () => {
    const log = execute('git log', ctx).output.join('\n')
    const places = commits.map(({ hash, subject }) => {
      expect(log).toContain(subject)
      return log.indexOf(`commit ${hash}`)
    })
    expect(places).toEqual([...places].sort((a, b) => a - b))
    expect(new Set(commits.map(({ hash }) => hash)).size).toBe(commits.length)
    expect(execute('git log --oneline', ctx).output).toHaveLength(commits.length)
  })

  it('marks where each note starts', () => {
    const notes = execute('git log', ctx).output.filter((line) => line.startsWith('    > '))
    expect(notes).toHaveLength(commits.length)
    expect(notes[0]).toContain(commits[0].body!.split(' ')[0])
  })

  it('shows a commit by its hash or its distance from HEAD', () => {
    const [head, previous] = commits
    expect(execute('git show', ctx).output.join('\n')).toContain(head.subject)
    const shown = execute(`git show ${previous.hash.slice(0, 4)}`, ctx).output
    expect(shown.join('\n')).toContain(previous.subject)
    expect(execute('git show HEAD~1', ctx).output).toEqual(shown)
    for (const ref of ['zzzzzzz', 'HEAD~99']) {
      expect(execute(`git show ${ref}x`, ctx).failed).toBe(true)
    }
  })

  it('blames each skill once, on the first commit to use it', () => {
    const blame = execute('git blame', ctx).output
    const typeScript = blame.filter((line) => line.endsWith(' TypeScript'))
    const first = [...commits].reverse().find(({ added }) => added.includes('TypeScript'))!
    expect(typeScript).toHaveLength(1)
    expect(typeScript[0]).toContain(first.hash)
    expect(execute('git blame narnia', ctx).failed).toBe(true)
  })
})

describe('loadshedding', () => {
  it('starts the stage it is given, and ends at 0', () => {
    const stageOf = (command: string) => execute(command, funCtx).action.stage
    expect(stageOf(`loadshedding ${MAX_STAGE}`)).toBe(MAX_STAGE)
    expect(stageOf('loadshedding')).toBeGreaterThan(0)
    expect(stageOf('loadshedding 0')).toBe(0)
  })

  it.each([MAX_STAGE + 1, -1, 1.5, 'x'])('has no stage %s', (stage) => {
    expect(execute(`loadshedding ${stage}`, funCtx).failed).toBe(true)
  })

  it('is turned down in Professional mode with the offer of Fun mode, like a cheat', () => {
    const result = execute('loadshedding 4', ctx)
    expect(result.output).toEqual([refusalOf(Cheat.eskom).text])
    expect(result.offersFun).toBe(true)
    expect(result.action.type).toBe(TerminalActionType.none)
  })
})
