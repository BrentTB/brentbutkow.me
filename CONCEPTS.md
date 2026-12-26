# CONCEPTS

Hand-curated cross-reference: idea → entry-point files. Pairs with [CLAUDE.md](CLAUDE.md) (rules). Use this to find _where_ a concept lives before opening source.

## Dual personality (Professional ↔ Fun)

The site flips between recruiter-ready and playful. Not a flag — a system with three patterns (conditional render, swapped copy, CSS reactions).

- State: [src/contexts/FunModeProvider.tsx](src/contexts/FunModeProvider.tsx), [src/contexts/useFunMode.ts](src/contexts/useFunMode.ts) (`useFunMode` hook)
- Persistence + CSS bridge: [src/modes/fun-mode.ts](src/modes/fun-mode.ts) (localStorage + `html.fun-mode` class)
- Toggle UI: [src/components/ModeToggle.tsx](src/components/ModeToggle.tsx)
- Conditional content example: [src/pages/Home/HomePage.tsx](src/pages/Home/HomePage.tsx) (jokes)
- Swapped copy example: [src/pages/Home/data.ts](src/pages/Home/data.ts) (`subtitle` vs `subtitleFun`)
- CSS reaction pattern: `:global(html.fun-mode) & { ... }` inside any `*.module.scss`

## Routing as single source of truth

Nav, router, doc-title and 404 all derive from the route table. To add a page, follow the `new-page` skill.

- Paths: [src/routes/routes.paths.ts](src/routes/routes.paths.ts) (`routePaths`); SEO meta: [src/routes/routes.meta.ts](src/routes/routes.meta.ts) (`routesMeta`)
- Config: [src/routes/routes.config.tsx](src/routes/routes.config.tsx) — exports `routes`
- Renderer: [src/routes/Router.tsx](src/routes/Router.tsx)
- Head/SEO sync (title, description, canonical, OG): [src/routes/useRouteMeta.ts](src/routes/useRouteMeta.ts)
- Nav reuses config: [src/components/navbar/Navbar.tsx](src/components/navbar/Navbar.tsx) (filters `dontShowInNavbar`)

## Search engine announcements (IndexNow)

After each production deploy, Bing and the other IndexNow engines are sent the URLs whose sitemap entry changed. An edited page is only announced if its `<lastmod>` changed. Google doesn't use IndexNow.

- Trigger: [.github/workflows/indexnow.yml](.github/workflows/indexnow.yml) (runs on Vercel's production deployment status; run it by hand to send every page)
- Runner: [scripts/indexnow.mjs](scripts/indexnow.mjs); logic: [scripts/indexnow-urls.ts](scripts/indexnow-urls.ts)
- Key: `public/<key>.txt`, public by design (engines fetch it to confirm the request came from this site)

## Animated favicon

The tab icon is a terminal path (`~bb` on home, `~gs` on Gulag Sort…) that types itself over on navigation, plays an idle animation every few seconds, and shows a zzz loop while the tab is in the background.

- Each page's path: `tabIcon` in [src/routes/routes.meta.ts](src/routes/routes.meta.ts) (at most 3 characters)
- Frames and animations (pure data): [src/favicon/favicon-timeline.ts](src/favicon/favicon-timeline.ts); what plays when: [src/favicon/favicon-player.ts](src/favicon/favicon-player.ts)
- Canvas drawing: [src/favicon/favicon-renderer.ts](src/favicon/favicon-renderer.ts); wiring (timers, visibility, reduced motion): [src/favicon/useAnimatedFavicon.ts](src/favicon/useAnimatedFavicon.ts), called in `Router`
- Static `~bb` files in `public/` (what crawlers and Safari see): `npm run generate:favicons` ([scripts/generate-favicons.mjs](scripts/generate-favicons.mjs)) draws them with the same renderer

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

## Career timeline

`/timeline` draws the Experience, Education and Achievements data on one scale (long quiet runs of years are squeezed): braces for things that lasted, lines for achievements. No dates of its own; it parses the `period` strings those pages show.

- Positions (pure): [src/pages/Timeline/engine/layout.ts](src/pages/Timeline/engine/layout.ts); keeping labels apart: [pack-labels.ts](src/pages/Timeline/engine/pack-labels.ts); reading periods: [period.ts](src/pages/Timeline/engine/period.ts)
- Drawing: [src/pages/Timeline/components/Timeline.tsx](src/pages/Timeline/components/Timeline.tsx); brace shape: [brace-path.ts](src/pages/Timeline/engine/brace-path.ts), or [Brace.tsx](src/pages/Timeline/components/Brace.tsx) for a long one whose label follows the scroll
- Links into a row on another page: ids in [src/data/entry-ids.ts](src/data/entry-ids.ts), scrolled to by `scrollToHashOrTop` in [anchor-scroll.ts](src/components/utils/anchor-scroll.ts)

## Design tokens & shared SCSS

Atomic colors, fonts, spacing live in CSS custom properties — never hard-code.

- Tokens: [src/index.scss](src/index.scss) `:root` (deep-ink palette + warm-gold `--accent`)
- Mixins + Fun-mode keyframes: [src/styles/\_shared.scss](src/styles/_shared.scss) (`card-base`, `float`)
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

## Effects & atmosphere

- Background glyph field (oozing blobs of light, gold cursor trail, click drops a blob; Fun-mode only): [src/components/effects/GlyphField/GlyphField.tsx](src/components/effects/GlyphField/GlyphField.tsx), tuning in [engine/config.ts](src/components/effects/GlyphField/engine/config.ts)
- Film-grain + radial glow: `body::before` in [src/index.scss](src/index.scss)

## Cheat codes

GTA codes typed anywhere on the site, or entered in the home terminal. Fun mode only: Professional turns
them down with a note, [src/components/CheatHud/CheatRefusal.tsx](src/components/CheatHud/CheatRefusal.tsx).

- Add or change a cheat: code and effect copy in [src/cheats/cheat-codes.ts](src/cheats/cheat-codes.ts); what it changes in [src/cheats/cheat-state.ts](src/cheats/cheat-state.ts)
- Key listener: [src/cheats/useCheatCodes.ts](src/cheats/useCheatCodes.ts); shared state and the trophy: [src/cheats/cheat-store.ts](src/cheats/cheat-store.ts)
- Cheats that play with the page, one folder each, mounted by [src/cheats/effects/PageCheats.tsx](src/cheats/effects/PageCheats.tsx): [jetpack/](src/cheats/effects/jetpack/) (`ROCKETMAN`), [big-bang/](src/cheats/effects/big-bang/) (`BIGBANG`), [bubble-cars/](src/cheats/effects/bubble-cars/) (`BUBBLECARS`), [tank/](src/cheats/effects/tank/) (`GIVEUSATANK`)
- Shared by `BIGBANG` and the tank: finding and copying what is on screen in [debris/](src/cheats/effects/debris/), and playing once per code in [src/cheats/effects/useOneShot.ts](src/cheats/effects/useOneShot.ts)
- Popup, HUD, police lights and their timers: [src/components/CheatHud/CheatHud.tsx](src/components/CheatHud/CheatHud.tsx)

## Test gates (cannot bypass)

[.husky/pre-commit](.husky/pre-commit) runs: `typecheck:fast` → eslint staged → vitest related → prettier. Every hook ships with a colocated test; every bug fix ships with a regression test.

## External entry points

- Vercel SPA rewrites: [vercel.json](vercel.json)
- Analytics (env-gated): `@vercel/analytics`, `@vercel/speed-insights` in [src/App.tsx](src/App.tsx)
