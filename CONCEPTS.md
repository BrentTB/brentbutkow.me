# CONCEPTS

Where each part of the site lives: a line on what it is, then the files to open first. Rules and how-tos
belong in the `CLAUDE.md` files and skills, not here. Add an entry when a new area would be hard to find by name.

## Site-wide

### Professional ↔ Fun mode

One toggle flips the whole site. How to use it: [src/CLAUDE.md](src/CLAUDE.md).

- State: [FunModeProvider.tsx](src/contexts/FunModeProvider.tsx), read with [useFunMode.ts](src/contexts/useFunMode.ts)
- Saving it and the `html.fun-mode` class: [fun-mode.ts](src/modes/fun-mode.ts)
- Toggle: [ModeToggle.tsx](src/components/ModeToggle.tsx)

### Routing and page metadata

Nav, router, titles, social tags and the 404 page all come from one route table. To add a page, use the `new-page` skill.

- Paths: [routes.paths.ts](src/routes/routes.paths.ts); titles and descriptions: [routes.meta.ts](src/routes/routes.meta.ts); components: [routes.config.tsx](src/routes/routes.config.tsx)
- Head tags in the browser: [useRouteMeta.ts](src/routes/useRouteMeta.ts)
- Hosting: [vercel.json](vercel.json). A route with a `:param` needs its own rewrite there, or it returns a 404
- Social cards: [generate-og.mjs](scripts/generate-og.mjs) (use the `og-card` skill)

### Prerendering

The build writes each static page's HTML, and the browser hydrates it. Rules for hydration-safe code: [src/CLAUDE.md](src/CLAUDE.md).

- Per-page head tags, plus `spa.html` (dynamic routes) and `404.html` (unknown URLs): [prerender-plugin.ts](scripts/prerender-plugin.ts)
- Page content: [prerender-pages.mjs](scripts/prerender-pages.mjs), using [prerender-renderer.tsx](scripts/prerender-renderer.tsx) and [prerender-html.ts](scripts/prerender-html.ts)
- Hydrate or render fresh: [should-hydrate.ts](src/should-hydrate.ts)

### Telling Bing about changed pages (IndexNow)

After a production deploy, every URL whose [sitemap](public/sitemap.xml) entry changed is sent to Bing and the other IndexNow engines. An edited page is only sent if its `<lastmod>` changed. Google doesn't take part.

- Trigger: [indexnow.yml](.github/workflows/indexnow.yml) (run it by hand to send every page)
- Script: [indexnow.mjs](scripts/indexnow.mjs); logic: [indexnow-urls.ts](scripts/indexnow-urls.ts)
- `public/<key>.txt` is the key. It is public by design

### Layout and styling

- Page layout rules: [src/pages/CLAUDE.md](src/pages/CLAUDE.md); row components: [DetailCard.tsx](src/components/cards/DetailCard.tsx), [ArticleOrLinkCard.tsx](src/components/cards/ArticleOrLinkCard.tsx)
- Styling rules: [src/styles/CLAUDE.md](src/styles/CLAUDE.md); tokens and the film grain: [index.scss](src/index.scss); mixins: [\_shared.scss](src/styles/_shared.scss)
- Fun-mode background: [GlyphField.tsx](src/components/effects/GlyphField/GlyphField.tsx), tuned in [config.ts](src/components/effects/GlyphField/engine/config.ts)

### Backend calls

The backend is a separate repo.

- Base URL and every route: [api.ts](src/api/api.ts); loading data in a component: [useApiResource.ts](src/api/useApiResource.ts)
- Private dashboard at `/admin`: [AdminPage.tsx](src/pages/Admin/AdminPage.tsx)

## Playful extras

Every easter egg is listed in [EASTER_EGGS.md](EASTER_EGGS.md).

### Home terminal

- Commands and Tab completion, without React: [terminal-engine.ts](src/pages/Home/components/Terminal/terminal-engine.ts)
- Input and history: [useTerminal.ts](src/pages/Home/components/Terminal/useTerminal.ts)
- What commands do to the rest of the site, shared with `brent.terminal()`: [terminal-actions.ts](src/pages/Home/components/Terminal/terminal-actions.ts)
- What `top` lists and `kill` removes: [processes.ts](src/processes/processes.ts), with [Killable.tsx](src/processes/Killable.tsx) around each part
- Commits for `git log`: [git-log.ts](src/pages/Home/components/Terminal/git-log.ts)

### Visitor trophies

Trophies a visitor earns by using the site, kept in `localStorage`. Brent's own awards are in [Achievements/data.ts](src/pages/Achievements/data.ts).

- Unlocking and storage: [visitor-achievements.ts](src/achievements/visitor-achievements.ts); names and hints: [achievements/data.ts](src/achievements/data.ts)
- Shown in [VisitorTrophies.tsx](src/pages/Achievements/components/VisitorTrophies.tsx) and the [AchievementToast](src/components/AchievementToast/)

### Cheat codes

GTA codes typed anywhere, or entered in the home terminal. They only work in Fun mode.

- Codes and copy: [cheat-codes.ts](src/cheats/cheat-codes.ts); what each one changes: [cheat-state.ts](src/cheats/cheat-state.ts)
- Key listener: [useCheatCodes.ts](src/cheats/useCheatCodes.ts); shared state: [cheat-store.ts](src/cheats/cheat-store.ts)
- Cheats that play with the page, one folder each: [effects/](src/cheats/effects/), mounted by [PageCheats.tsx](src/cheats/effects/PageCheats.tsx)
- Keeping the popup and HUD on screen above a phone's keyboard: [useVisibleTop.ts](src/components/CheatHud/useVisibleTop.ts)
- Popup, HUD and the Professional-mode refusal: [CheatHud/](src/components/CheatHud/)

### Animated favicon

The tab icon is a terminal path that types itself on navigation, idles, and sleeps in a background tab.

- Each page's path: `tabIcon` in [routes.meta.ts](src/routes/routes.meta.ts)
- Frames: [favicon-timeline.ts](src/favicon/favicon-timeline.ts); what plays when: [favicon-player.ts](src/favicon/favicon-player.ts); drawing: [favicon-renderer.ts](src/favicon/favicon-renderer.ts)
- Static icons for crawlers and Safari: `npm run generate:favicons`

### Screensaver

The ~bb that bounces around an idle Fun-mode page.

- When it starts: [useIdleStart.ts](src/screensaver/useIdleStart.ts), [screensaver-paths.ts](src/screensaver/screensaver-paths.ts); what stops it: [useDismissOnInput.ts](src/screensaver/useDismissOnInput.ts)
- Its path, planned so it hits a corner: [bounce.ts](src/screensaver/bounce.ts)

### Load shedding

The page goes dark and the cursor is a torch. It is a cheat, so its state is in [cheat-state.ts](src/cheats/cheat-state.ts): stages and timing in [load-shedding.ts](src/loadShedding/load-shedding.ts), the page in [LoadShedding.tsx](src/loadShedding/LoadShedding.tsx)

### Maze

A first-person maze in text, opened by `doom` in the terminal. Its doors are pages.

- Map, doors and copy: [data.ts](src/maze/data.ts); walking and seeing, without React: [raycast.ts](src/maze/raycast.ts), [controls.ts](src/maze/controls.ts)
- Drawing: [draw-view.ts](src/maze/draw-view.ts); input and the frame loop: [useMaze.ts](src/maze/useMaze.ts); layout: [Maze.tsx](src/maze/Maze.tsx)

### Exploded view

The page pulled apart into its layers, by `explode` in the terminal.

- Taking the page apart: [page-layers.ts](src/explodedView/page-layers.ts), with the pieces the cheats use ([find-debris.ts](src/cheats/effects/debris/find-debris.ts))
- Turning and spreading it: [pose.ts](src/explodedView/pose.ts), [usePoseControls.ts](src/explodedView/usePoseControls.ts); drawing: [ExplodedView.tsx](src/explodedView/ExplodedView.tsx)

### Grapple

A ball that hooks to the mouse, by `grapple` in the terminal.

- How it swings, without React: [swing.ts](src/grapple/swing.ts); drawing: [draw-grapple.ts](src/grapple/draw-grapple.ts)
- Mouse, touch and what the page still gets: [useGrapple.ts](src/grapple/useGrapple.ts); where it may go: [Grapple.tsx](src/grapple/Grapple.tsx)

### Printing

Professional mode prints a clean page: the `@media print` rules at the end of [index.scss](src/index.scss). Fun mode prints a till slip instead: [receipt.ts](src/tillSlip/receipt.ts), [TillSlip.tsx](src/tillSlip/TillSlip.tsx). The pages on it: [visit.ts](src/tillSlip/visit.ts)

### Two windows

Glyphs stream between two open windows of the site. What both windows work out: [window-link.ts](src/windowLink/window-link.ts); finding each other and drawing: [useWindowLink.ts](src/windowLink/useWindowLink.ts)

### Outside the page

- Text card for curl: [curl-card.ts](src/curlCard/curl-card.ts), served by the user-agent rule in [vercel.json](vercel.json) and printed by the terminal's `curl`
- `brent` in the browser console: [dev-console.ts](src/devConsole/dev-console.ts)
- Teapot page and its 418 status: [TeapotPage.tsx](src/pages/Teapot/TeapotPage.tsx), [vercel.json](vercel.json)

## Games

Shared by the board games: [gameStage/](src/components/gameStage/) (board frame, seats, settings sheet).

### Online play

Two-player rooms over short polling, used by Othello and Tic-Tac-Toe. The shared code knows no game's rules.

- Room state and moves: [useOnlineRoom.ts](src/multiplayer/useOnlineRoom.ts); endpoints: [rooms-api.ts](src/multiplayer/rooms-api.ts); UI: [OnlinePanel.tsx](src/multiplayer/OnlinePanel/OnlinePanel.tsx)
- What a game plugs in: [Othello/online.ts](src/projects/Othello/online.ts), [TicTacToe/online.ts](src/projects/TicTacToe/online.ts). Some of their rules must match the backend's

### Othello and 4×4×4 Tic-Tac-Toe

Both follow the same layout.

- Rules: [Othello board.ts](src/projects/Othello/engine/board.ts), [Tic-Tac-Toe board.ts](src/projects/TicTacToe/engine/board.ts)
- Computer player: [Othello opponent.ts](src/projects/Othello/engine/opponent.ts) (the hard level searches in [a worker](src/projects/Othello/engine/search.worker.ts)), [Tic-Tac-Toe opponent.ts](src/projects/TicTacToe/engine/opponent.ts)
- Tic-Tac-Toe's cube: [geometry.ts](src/projects/TicTacToe/engine/geometry.ts), [useCamera.ts](src/projects/TicTacToe/useCamera.ts)

### Null Space

Canvas space-defence game. Use the `null-space-change` skill before changing it.

- Game loop: [game-loop.ts](src/projects/NullSpace/engine/game-loop.ts); state types: [types.ts](src/projects/NullSpace/engine/types.ts)
- Drawing: [renderer/](src/projects/NullSpace/renderer/); React side: [useNullSpace.ts](src/projects/NullSpace/useNullSpace.ts)
- Balance numbers, version and changelog: [data.ts](src/projects/NullSpace/data.ts)

### Pixel World Simulator

Falling-sand sandbox.

- One tick, and why its steps run in that order: [tick.ts](src/projects/PixelWorldSimulator/engine/tick.ts)
- Materials: [materials.ts](src/projects/PixelWorldSimulator/engine/materials.ts); how they react: [reactions.ts](src/projects/PixelWorldSimulator/engine/reactions.ts)
- React side: [usePixelWorld.ts](src/projects/PixelWorldSimulator/usePixelWorld.ts); drawing: [render.ts](src/projects/PixelWorldSimulator/render.ts)

## Tools and exhibits

### Recall Radar

Food-recall dashboard. To add a country or source, use the `recall-radar-country` skill.

- Dashboard: [RecallRadar.tsx](src/projects/RecallRadar/RecallRadar.tsx); one recall: [RecallDetail.tsx](src/projects/RecallRadar/RecallDetail.tsx)
- Queries and links: [api.ts](src/projects/RecallRadar/api.ts)
- Email alerts (confirm, manage, unsubscribe): [subscription/](src/projects/RecallRadar/subscription/)

### Malicious UX

Museum of dark patterns. Rules for adding one: [MaliciousUx/CLAUDE.md](src/projects/MaliciousUx/CLAUDE.md).

- Exhibits and their order: [registry.ts](src/projects/MaliciousUx/exhibits/registry.ts); wall labels: [data.ts](src/projects/MaliciousUx/data.ts)

### ASCII Art and Image Encoder

- ASCII Art: [useAsciiArt.ts](src/projects/AsciiArt/useAsciiArt.ts), image to characters in [ascii-frame.ts](src/projects/AsciiArt/engine/ascii-frame.ts), PDF export in [export/](src/projects/AsciiArt/export/)
- Image Encoder: hiding and reading messages in [codec.ts](src/projects/ImageEncoder/engine/codec.ts), run off the main thread by [codec.worker.ts](src/projects/ImageEncoder/codec.worker.ts)
