# Review rules for brentbutkow.me

What the global `cr` skill checks here on top of its own list. How a review runs is in that skill, not
here.

- **Base branch**: `dev`
- **Checks**: `npm run check` (tsc, ESLint, knip) and `npm test`
- **Hub files**, read last when a review is split: `routes.config.tsx`, `Router.tsx`, `App.tsx`,
  `data.types.ts`

The rules in [CLAUDE.md](../CLAUDE.md) apply, above all its "recurring review misses", and so do the
nested `CLAUDE.md` files of the folders touched.

## Propagation

- **Routing**: a route added, changed, or removed in `routes.config.tsx` with `routePaths`,
  `Router.tsx`, the Navbar, the sitemap, or a `Link` or `SafeLink` `to=` left behind.
- **Types and data**: a field added to or removed from a type with a `data.ts` left behind.
- **Fun mode**: new content for one mode and not the other. A `subtitle` may need a `subtitleFun`, and
  fun-only CSS animation is scoped to `:global(html.fun-mode) &`.
- **Paired strings**: a changed label whose `aria-label`, mobile counterpart, or fun-mode twin is stale.
- **Copy**: counts that need a plural ("1 states" shipped), and hints that list options when the
  options vary ("…or company" shown for a country with no company filter).
- **Design tokens**: a colour or font written out where a CSS custom property from `index.scss` exists.
- **Game changelog**: a change to a game with its `CHANGELOG` and version in `data.ts` left behind.
  Null Space has one in `src/projects/NullSpace/data.ts`.

## Security

The site takes input: a contact form, recall-alert subscriptions, leaderboards, and online game rooms.

- `dangerouslySetInnerHTML` with input that was not sanitised.
- External URLs built from input without a check, and raw `<a href>` to other sites in place of
  `SafeLink`.
- Server JSON and `localStorage` cast with `as` in place of a guard like `isJokeType`, or read with no
  bound: a length cap, a shape check, a phase check for old saves.

## Bugs that have shipped here

- An effect that reads a stale closure, or a deps array that does not match the values used.
- A Null Space `GameState` field lost between save and load: the `...state` spread drops fields that
  were changed locally.
- Objects, arrays, gradients, or closures created on every frame of a canvas render.
- A label that does not match what happens: a "Download CV" that navigated, a seen toggle that left
  the row under "Unread".

## Tests

Critical when missing: a colocated test for a new or changed `useX` hook, engine module, or
interactive branch of a component.

## Accessibility beyond lint

Focus trapped and restored in dialogs, `prefers-reduced-motion` on new animation, Home and End in
composite widgets, and `aria-pressed` and focus handled as the sibling components do.
