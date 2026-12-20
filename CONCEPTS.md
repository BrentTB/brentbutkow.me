# CONCEPTS

Hand-curated cross-reference: idea → entry-point files. Pairs with [CLAUDE.md](CLAUDE.md) (rules). Use this to find _where_ a concept lives before opening source.

## Dual personality (Professional ↔ Fun)

The site flips between recruiter-ready and playful. Not a flag — a system with three patterns (conditional render, swapped copy, CSS reactions).

- State: [src/contexts/FunModeProvider.tsx](src/contexts/FunModeProvider.tsx), [src/contexts/FunMode.ts](src/contexts/FunMode.ts) (`useFunMode` hook)
- Persistence + CSS bridge: [src/modes/fun-mode.ts](src/modes/fun-mode.ts) (localStorage + `html.fun-mode` class)
- Toggle UI: [src/components/ModeToggle.tsx](src/components/ModeToggle.tsx)
- Conditional content example: [src/pages/Home/HomePage.tsx](src/pages/Home/HomePage.tsx) (jokes)
- Swapped copy example: [src/pages/Home/data.ts](src/pages/Home/data.ts) (`subtitle` vs `subtitleFun`)
- CSS reaction pattern: `:global(html.fun-mode) & { ... }` inside any `*.module.scss`

## Routing as single source of truth

Add a page = edit one config file. Nav, router, doc-title, 404 all derive.

- Config: [src/routes/routes.config.tsx](src/routes/routes.config.tsx) — exports `routePaths`, `routes`
- Renderer: [src/routes/Router.tsx](src/routes/Router.tsx)
- Head/SEO sync (title, description, canonical, OG): [src/routes/useRouteMeta.ts](src/routes/useRouteMeta.ts)
- Nav reuses config: [src/components/navbar/Navbar.tsx](src/components/navbar/Navbar.tsx) (filters `dontShowInNavbar`)

## Prerendering + hydration

Static routes ship their rendered HTML (crawlers without JS see content and links); the browser hydrates it.

- Build: [scripts/prerender-plugin.ts](scripts/prerender-plugin.ts) (per-route meta + `spa.html` fallback) → [scripts/prerender-renderer.tsx](scripts/prerender-renderer.tsx) (SSR entry) → [scripts/prerender-pages.mjs](scripts/prerender-pages.mjs) (writes content in)
- HTML composition + lazy-route CSS links: [scripts/prerender-html.ts](scripts/prerender-html.ts)
- Hydrate vs fresh render: [src/should-hydrate.ts](src/should-hydrate.ts), [src/main.tsx](src/main.tsx)
- Hydration-safe browser reads: [src/utils/useStoredState.ts](src/utils/useStoredState.ts), [src/components/utils/useMediaQuery.ts](src/components/utils/useMediaQuery.ts), [src/components/footer/useCurrentYear.ts](src/components/footer/useCurrentYear.ts)
- Guard: [scripts/prerender-hydration.test.tsx](scripts/prerender-hydration.test.tsx)

## Content/JSX separation

Pages render structure; content lives next to them in `data.ts`, typed centrally.

- Shared types: [src/data/data.types.ts](src/data/data.types.ts)
- Pattern: each `src/pages/<page>/` has `<Page>.tsx` + `data.ts` + `<Page>.module.scss`

## Editorial page layout (not card grids)

Pages are de-carded — hairline rows, not boxes. Two atoms cover most cases.

- Timeline rows (Experience, Education): [src/components/cards/DetailCard.tsx](src/components/cards/DetailCard.tsx)
- Link rows (Achievements, Fun Stuff, Contact): [src/components/cards/ArticleOrLinkCard.tsx](src/components/cards/ArticleOrLinkCard.tsx)
- Page header (title only, no subtitle): [src/components/PageFormatting/PageHeader.tsx](src/components/PageFormatting/PageHeader.tsx)
- Class-collision gotcha: don't set layout on page-level `.card` — put it on an inner wrapper (see ContactCard)

## Design tokens & shared SCSS

Atomic colors, fonts, spacing live in CSS custom properties — never hard-code.

- Tokens: [src/index.scss](src/index.scss) `:root` (deep-ink palette + warm-gold `--accent`)
- Mixins + Fun-mode keyframes: [src/styles/\_shared.scss](src/styles/_shared.scss) (`card-base`, `float`, `glow`, `rainbow-shadow`)
- Use via `@use '../../styles/shared' as *;`

## Null Space (canvas game inside the portfolio)

Full HTML5 game with engine, systems, abilities, semver changelog. Lives at [src/projects/NullSpace/](src/projects/NullSpace/).

- Game loop: `engine/game-loop.ts` (`createInitialState`, `updateGameState`, …)
- Subsystems: `engine/abilities/`, `engine/entities/`, `engine/systems/`, `engine/world/`, `spaceMetalAbilities/`
- Changelog rule: update `CHANGELOG` + `GAME_VERSION` in `data.ts` per semver (major = breaking save, minor = feature, patch = balance/fix)
- Reusable primitive example: `engine/math/homing.ts` (`homeTowardTarget`) — used by power orbs and clicked space metals

## Malicious UX (museum of dark patterns)

Twenty-two deliberately hostile widgets across five wings, each in a "vitrine" beside a museum wall label. Lives at [src/projects/MaliciousUx/](src/projects/MaliciousUx/).

- Add a specimen: component folder under `exhibits/` (`X.tsx` + `X.module.scss` + `data.ts` for its microcopy), a `placards` entry + `ExhibitId` in the project's `data.ts`/`malicious-ux.types.ts`, then a `widgets` entry and a `catalogue` row in `exhibits/registry.ts`. `registry.test.ts` fails if any of those are missed.
- `catalogue` in `registry.ts` is the walking order and the only place it is written down; `DP-###` accession codes are derived from position, so a specimen can be inserted mid-list without renumbering anything by hand.
- **Keyboard-honesty contract**: hostility fires on pointer input only, gated by `usePointerIntent`. Tab + Enter always does what the label says. `exhibits/keyboard-honesty.test.tsx` is the guard — a new exhibit with a pointer trick belongs in it.
- Shared behaviours: `useEvasiveTarget` (+ pure `engine/evade.ts`), `useOffscreenReset`, `useReturningPrompt`
- Specimen palette (deliberately _not_ the site tokens — the widgets are meant to look foreign): `styles/_exhibit.scss`
- Fun mode turns the dials up rather than changing the patterns: `hostilityFor()` in `data.ts`
- Scroll-triggered and scrolling exhibits own their own frame: nothing here drives the page's scrollbar, and the back-button trap never touches real `history` (its browser chrome is drawn)
- The payment exhibit shows a saved card and totals only. It has no card fields, and a test asserts there are none

## Pixel World Simulator (falling-sand sandbox)

Seeded, deterministic falling-sand world drawn to one canvas. Lives at [src/projects/PixelWorldSimulator/](src/projects/PixelWorldSimulator/).

- Loop + renderer: `usePixelWorld.ts` (fixed-step rAF accumulator), `render.ts` (one `putImageData` per frame)
- Engine: `engine/tick.ts` drives `step`, `heat`, `reactions`, `kinetic`, `forces`, `life`; materials are data in `engine/materials.ts`
- Share links: `useShareLink.ts` + `engine/snapshot.ts` (whole grid, deflated, in the URL hash)

## Maze & Dungeon Generator (procedural generators you watch build)

Every generator and solver is a `function*` that yields once per visible change; one rAF loop pulls N steps a frame. Lives at [src/projects/MazeDungeonGenerator/](src/projects/MazeDungeonGenerator/).

- Step contract: `engine/stepper.ts` (`StepGenerator`, `advance`, `drain`); add an algorithm to `MAZE_BUILDERS` in `engine/maze/algorithms.ts` and `algorithms.test.ts` checks it builds a perfect maze
- Solver: `engine/solve.ts` (`floodSolve`, BFS one ring per step) takes a neighbour reader, so it works on any grid type
- Run = build then solve in one stream: `engine/run.ts` (`createRun`), wrapped by `engine/maze/maze-run.ts` and `engine/dungeon/dungeon-run.ts`; driven by `hooks/useGeneratorRun.ts` (shared pace, so the race is fair)
- Dungeons: add a generator to `DUNGEON_BUILDERS` in `engine/dungeon/algorithms.ts`; its test checks every open cell is connected and the edge stays rock. Renderers share `render/overlay.ts` (palette, flood, path, markers)
- Share links are seed + settings only (`engine/share.ts`), so the same seed always rebuilds the same maze

## Shared tool-page pieces

- `components/inputs/Transport/` (play/pause, step, speed), `components/fullscreen/useFullscreen.ts`, `components/utils/useShareNote.ts` (clipboard + address bar + self-clearing note), `control-button` mixin in `_shared.scss`, `randomInt`/`shuffle` in `utils/rng.ts`

## Effects & atmosphere

- Background water-ripple layer (mouse/touch reactive, Fun-mode only): [src/components/effects/WaterRipple.tsx](src/components/effects/WaterRipple.tsx)
- Film-grain + radial glow: `body::before` in [src/index.scss](src/index.scss)

## Test gates (cannot bypass)

[.husky/pre-commit](.husky/pre-commit) runs: `typecheck:fast` → eslint staged → vitest related → prettier. Every hook ships with a colocated test; every bug fix ships with a regression test.

## External entry points

- Vercel SPA rewrites: [vercel.json](vercel.json)
- Analytics (env-gated): `@vercel/analytics`, `@vercel/speed-insights` in [src/App.tsx](src/App.tsx)
