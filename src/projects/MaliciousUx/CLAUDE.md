# MaliciousUx/CLAUDE.md

Rules for the museum of dark patterns. See [root CLAUDE.md](../../../CLAUDE.md) for global rules.

- **Adding an exhibit**: a component folder under [exhibits/](exhibits/) (`X.tsx`, `X.module.scss`, and `data.ts` for its
  microcopy), an `ExhibitId` in [malicious-ux.types.ts](malicious-ux.types.ts), a `placards` entry in [data.ts](data.ts), then a
  `widgets` entry and a `catalogue` row in [registry.ts](exhibits/registry.ts). The types and
  [registry.test.ts](exhibits/registry.test.ts) catch a missed step.
- **`catalogue` is the only place the walking order is written.** `DP-###` codes come from position, so an exhibit can go
  anywhere in the list without renumbering by hand.
- **Keyboard users are never tricked.** Hostility fires on pointer input only, gated by
  [usePointerIntent.ts](usePointerIntent.ts). Tab + Enter always does what the label says. An exhibit with a pointer trick
  belongs in [keyboard-honesty.test.tsx](exhibits/keyboard-honesty.test.tsx).
- **Nothing escapes its frame.** Exhibits scroll themselves, never the page, and the back-button trap draws its own browser
  and never touches real `history`.
- **The payment exhibit has no card fields**, only a saved card and totals. A test asserts it.
- **Fun mode turns the dials up**, it doesn't change the patterns: `hostilityFor()` in [data.ts](data.ts).
- **Widgets are meant to look foreign**, so they use [\_exhibit.scss](styles/_exhibit.scss), not the site tokens.
- Reuse the shared behaviours before writing new ones: [useEvasiveTarget.ts](useEvasiveTarget.ts),
  [useOffscreenReset.ts](useOffscreenReset.ts), [useReturningPrompt.ts](useReturningPrompt.ts).
