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

## Proxy War (deterministic bot arena, Phase-1 prototype)

Bots fight in a pure fixed-tick sim; a match is simulated up front and "watching" is array playback, so scrubbing is indexing. Gate-fenced: noindex route, no games-list card until it passes the fun gate ([docs/specs/proxy-war.md](docs/specs/proxy-war.md)). Lives at [src/projects/ProxyWar/](src/projects/ProxyWar/).

- Pure sim: `engine/arena.ts` (`createMatchState`, `updateArena`); driver: `engine/match.ts` (`simulateMatch`, `runBatch`)
- The bot seam (QuantumScript VM plugs in here in Phase 3): `bots/bot-controller.ts`; house bots in `bots/house/`
- Determinism kit: `engine/math/random.ts` (instance splitmix32, state inside `ArenaState`), `engine/math/det-trig.ts` (cross-browser exact trig); lint fence in [eslint.config.js](eslint.config.js) bans wall-clock, `Math.random`, and approximate `Math.*` under `ProxyWar/{engine,bots}/`
- Golden replays: `engine/golden-matches.test.ts` — behavior change ⇒ re-pin hashes + bump `ARENA_VERSION` in `data.ts` (same commit)
- Playback: `useArenaMatch.ts` (RAF over retained states); renderer (outside the fence, `Math.random` OK): `renderer/`

## Effects & atmosphere

- Background water-ripple layer (mouse/touch reactive, Fun-mode only): [src/components/effects/WaterRipple.tsx](src/components/effects/WaterRipple.tsx)
- Film-grain + radial glow: `body::before` in [src/index.scss](src/index.scss)

## Test gates (cannot bypass)

[.husky/pre-commit](.husky/pre-commit) runs: `typecheck:fast` → eslint staged → vitest related → prettier. Every hook ships with a colocated test; every bug fix ships with a regression test.

## External entry points

- Vercel SPA rewrites: [vercel.json](vercel.json)
- Analytics (env-gated): `@vercel/analytics`, `@vercel/speed-insights` in [src/App.tsx](src/App.tsx)
