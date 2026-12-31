# src/CLAUDE.md

Architecture, routing, folder conventions, and the Fun toggle. See [root CLAUDE.md](../CLAUDE.md) for stack, commands, tests, and global code-quality rules.

## Architecture

Entry: [main.tsx](main.tsx) → [App.tsx](App.tsx). `App` wires the shell:

```
BrowserRouter → FunModeProvider → FunBackground + [shell: Navbar + Router] + Footer + AchievementToast + CheatHud + PageCheats + Screensaver + LoadShedding + MazeOverlay + ExplodedOverlay + TillSlip + WindowLink + DevConsole + analytics
```

FunBackground is a layer behind the whole page, so it sits outside the `.shell` div. Footer sits outside it too, but inside
both providers: it reads `useFunMode` and `useLocation` for its fun-mode page-swap sign-off.

- **Routing is centralized + data-driven.** [routes.config.tsx](routes/routes.config.tsx) exports
  `routes: AppRoute[]`, built from `routePaths` in [routes.paths.ts](routes/routes.paths.ts). [Router.tsx](routes/Router.tsx) maps
  over `routes`; [Navbar.tsx](components/navbar/Navbar.tsx) reuses it (filtering `dontShowInNavbar`).
  Each route's `title` + `description` sync to the document head (title, meta description,
  self-referencing canonical, Open Graph, Twitter) via [useRouteMeta.ts](routes/useRouteMeta.ts)
  (called in `Router`; pattern-matches dynamic paths, unmatched → `*`/404). **Add a page by editing the
  config — never hard-code a path, nav link, title, or description.**
  - **New page checklist (SEO):** every new public route MUST (1) get a `routesMeta` entry with a
    meaningful `title` + `description` in [routes.meta.ts](routes/routes.meta.ts) (spread into the route
    via `metaFor`; `useRouteMeta` turns it into the page's title, meta description, canonical, Open Graph,
    and Twitter tags) — and (2) get a `<url>` entry added to
    [public/sitemap.xml](../public/sitemap.xml). The sitemap is a hand-maintained static file; a
    `site-invariants` test fails if an indexable route is missing from it, or an entry has no valid
    `<lastmod>`. Update a page's `<lastmod>` when its own content changes, not on every deploy. Skip the sitemap only for
    non-indexable routes (`noindex`, the `*`/404 catch-all, and dynamic detail pages like
    `/recall-radar/:source/:recallNumber`). Full runbook: the `new-page` skill.
- **Pages are prerendered, then hydrated.** `npm run build` renders every static route's HTML
  ([scripts/prerender-pages.mjs](../scripts/prerender-pages.mjs)); [main.tsx](main.tsx) hydrates it
  (Fun mode and the empty `spa.html` and `404.html` shells render fresh — [should-hydrate.ts](should-hydrate.ts)).
  **The first render must match the server's**, so never read `localStorage`, `matchMedia`, `window`,
  the clock, or unseeded randomness in a `useState` initializer or during render. Use
  [useStoredState](utils/useStoredState.ts) (storage), [useMediaQuery](components/utils/useMediaQuery.ts)
  (media queries), `useIsHydrating` (client-only UI), or an effect.
  [prerender-hydration.test.tsx](../scripts/prerender-hydration.test.tsx) hydrates every route as a
  returning visitor on a phone and fails on any mismatch.
- **State is minimal**: Context for the global Fun-mode flag, `useState` for local UI. No Redux/external store.
- **Content lives in `data.ts`**, not JSX — typed against [data/data.types.ts](data/data.types.ts).
  Components are presentational, fed via props.

## Layout / folder conventions

**Casing rule** — filename = primary export:

| Kind                             | Case         | Examples                                                |
| -------------------------------- | ------------ | ------------------------------------------------------- |
| `.tsx` component                 | `PascalCase` | `Hero.tsx`, `PageHeader.tsx`                            |
| Hook (`useX`)                    | `camelCase`  | `useFunMode.ts`, `useRouteMeta.ts`                      |
| Plain `.ts` (utils, data, logic) | `kebab-case` | `fun-mode.ts`, `jokes.ts`, `black-hole.ts`              |
| Folder mapping 1:1 to a `.tsx`   | `PascalCase` | `NullSpace/`, `GulagSort/`, `FunStuff/`, `Hero/`        |
| Folder for internal organization | `camelCase`  | `engine/`, `systems/`, `spaceMetalAbilities/`, `utils/` |

Name a hook file after the hook, not its concept (`useFunMode.ts`, not `FunMode.ts`).
Folder-per-component: `Thing/Thing.tsx` + `Thing/Thing.module.scss`.
Folder-per-page under [pages/](pages): `PageName.tsx`, `PageName.module.scss`, `data.ts`, plus a
local `components/` (PascalCase folders inside). Cross-page primitives live in [components/](components).

## The Professional ↔ Fun toggle (core feature)

The site's personality — treat it as first-class.

- **Source of truth**: [contexts/FunModeProvider.tsx](contexts/FunModeProvider.tsx) holds `isFunMode`.
  Read it with `useFunMode()` from [contexts/useFunMode.ts](contexts/useFunMode.ts) (throws outside the provider).
- **Persistence + CSS hook**: [modes/fun-mode.ts](modes/fun-mode.ts) persists to `localStorage` and
  toggles the `fun-mode` class on `<html>` — the bridge to styling.
- **Toggle UI**: [components/ModeToggle.tsx](components/ModeToggle.tsx), in the Navbar with `label1="Professional" label2="Fun"`.

When adding anything, ask "how should this behave in each mode?" Three patterns:

1. **Conditional render** — gate playful content with `isFunMode` (jokes in [HomePage.tsx](pages/Home/HomePage.tsx),
   GlyphField background, the `onlyShowInFunMode` flag).
2. **Swapped copy** — formal vs fun string picked by mode (`subtitle` vs `subtitleFun` in [Home/data.ts](pages/Home/data.ts)).
3. **CSS reactions** — `:global(html.fun-mode) & { ... }` inside a module for Fun-only animation/glow.

Professional mode stays clean, calm, recruiter-ready. Fun mode gets the animations, rainbow glows, jokes,
easter eggs (`/404` "Like the number 404?" link, Gulag Sort).
