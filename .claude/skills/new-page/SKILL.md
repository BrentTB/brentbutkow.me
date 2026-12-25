---
name: new-page
description: >-
  Runbook for adding a new page/route to the site: route table, SEO meta, sitemap,
  fun-mode behavior, and the propagation checks past reviews caught missing. Use whenever
  adding a page, route, subpage, or redirect — or when a new URL needs to exist.
---

# Add a page/route — runbook

Propagation-heavy workflow: a route touches five files that don't import each other. Do the
steps in order; each names its exact file.

## 1. Declare the path

[src/routes/routes.paths.ts](../../../src/routes/routes.paths.ts) — add to `routePaths`
(`kebab-case` URL). Nothing else may ever hard-code the URL string: consumers write
`routePaths.myPage`. The breadcrumb needs no entry here — it derives its trail from the path.

## 2. Add SEO meta (mandatory — the app throws without it)

[src/routes/routes.meta.ts](../../../src/routes/routes.meta.ts) — add a `routesMeta` entry
keyed by the path. `title` + `description` are required (`metaFor` throws at module init if
missing, and `routes.config.test.ts` asserts them). Optional: `jsonLd`, `noindex: true` for
non-indexable routes. The prerender plugin reads this file at build time — keep it free of
component imports.

**`ogImage` is required for anything indexable** — a `site-invariants` test fails without it, because a
page with no card of its own previews as the home card ("Brent Butkow — Full-stack engineer") wherever it
is shared. Follow the **og-card** skill: it covers the template variant, the copy shape, whether the page
earns bespoke art, and the generate-and-commit flow.

## 3. Create the page

Folder-per-page under `src/pages/`: folder `Thing/` with `ThingPage.tsx` +
`ThingPage.module.scss` + `data.ts` (existing pages: `Home/HomePage.tsx`,
`Education/EducationPage.tsx`). Copy lives in `data.ts`, not JSX; components are
presentational. Named exports only. Follow the editorial layout language in [src/pages/CLAUDE.md](../../../src/pages/CLAUDE.md)
(rows + hairlines, not card grids) and casing rules in [src/CLAUDE.md](../../../src/CLAUDE.md).

Wrap the page in the shared `<PageLayout>` and open with `<PageHeader title="…">` — the same two
elements every page uses, so page width, spacing, and the terminal breadcrumb rail (`~/my-page`)
all come for free; never hand-roll a bespoke wrapper with its own `max-width` (that's what made the
tool pages inconsistent). `PageHeader` takes optional children as an intro line under the title. For
a detail route whose trailing URL segments have no page of their own (e.g. `/x/:id`), pass
`parentPath` so those segments render as plain text and the breadcrumb links back to the nearest
real ancestor.

## 4. Register the route

[src/routes/routes.config.tsx](../../../src/routes/routes.config.tsx) — add an `AppRoute`
entry: `path: routePaths.myPage`, `element`, `...metaFor(routePaths.myPage)`. Default:
navbar pages load eagerly, everything else uses the `lazy(...)` pattern at the top of the
file (keeps leaf pages out of the initial bundle). Set `label` for a navbar tab, or
`dontShowInNavbar: true` and link to it from its parent page instead.
Fun-stuff subpages go in `funStuffRoutes` with paths composed from `funStuffSubRoutes`.

## 5. Decide fun-mode behavior (required decision, even if the answer is "nothing")

Every page answers "how does this behave in each mode?" — the three patterns (conditional
render / swapped copy / `:global(html.fun-mode) &` CSS) are in
[src/CLAUDE.md](../../../src/CLAUDE.md) "The Professional ↔ Fun toggle".

## 6. Sitemap (the step everyone forgets)

[public/sitemap.xml](../../../public/sitemap.xml) is hand-maintained — add a `<url>` block
(`loc` + `lastmod` + `changefreq` + `priority`, match neighbors). Skip only for `noindex` routes, the
`*` catch-all, and dynamic detail pages (`:param` paths).

`lastmod` is the date (`YYYY-MM-DD`) the page's own content last changed. Update it when the page's
text, links or main content change, and leave it alone for styling, refactors, Fun-mode extras and
routine deploys: Google ignores the dates on a site where they don't match real changes.

Nothing else needs a list updating. The home terminal's browsable filesystem and the sitemap
invariant both read `browsableRoutePaths` from [routes.meta.ts](../../../src/routes/routes.meta.ts),
which derives from the meta table — so a page with a meta entry is reachable from `ls`/`cd`/`tree`
automatically. It used to be a hand-kept list in `terminal-engine.ts`, and a game shipped missing
from it; if you find yourself editing a second copy of the route list, derive it instead.

## 7. Propagate and verify

- Link to the page from wherever users should find it (Projects page, parent page, navbar) —
  via `routePaths`, internal `<Link>`, never a literal string or raw `<a>` (lint blocks raw anchors).
- `npm run check` and `npm test` — `routes.config.test.ts` enforces unique paths,
  title/description presence, and navbar labels.
- New user-facing copy → run the humanizer skill. UI built → frontend-design skill applies.
- See the change working: follow the `visual-verify` skill (dev server port drifts — read
  the log, don't trust the default).
