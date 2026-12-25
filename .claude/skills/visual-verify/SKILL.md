---
name: visual-verify
description: >-
  Runbook for verifying a UI change in the running app with the preview tools — covers the
  one failure class (visual regressions: overflow, z-index, lost styles, broken layout) that
  no lint or unit test catches. Use after any change to markup or styles a user can see,
  before declaring the work done.
---

# Verify a UI change in the browser — runbook

Unit tests pass and the page is still broken: five past reviews found visual regressions
(menu behind a dialog, mobile canvas overflow, animation that won't replay). This runbook
is how to actually look.

**Hand this to the `checker` agent.** Give it the URL or port, the click path, and a pass/fail list built
from the steps below (sizes, both modes, 375px), and ask for a short verdict with evidence. Take
screenshots in the main session only for what you must judge by eye, and for the final look.

The tools are the `mcp__Claude_Browser__*` set; the names below drop that prefix.

## 1. Start the dev server

- `preview_start` with the `dev` config from [.claude/launch.json](../../../.claude/launch.json).
- The port is pinned to **5173** (`strictPort` in [vite.config.ts](../../../vite.config.ts)), so Vite
  fails to start when another session's server holds it. Start yours on another explicit port
  (`npm run dev -- --port 5180`), never 5174, which belongs to something else on this machine.
- If the page comes up blank or as `chrome-error://`, read the `Local:` line in `preview_logs` and
  `navigate` there.

## 2. Check for errors before looking at pixels

- `read_console_messages` with `onlyErrors: true` — a clean console is the baseline.
- `read_network_requests` if the change involves data or assets.

## 3. Inspect state, not screenshots

- `read_page` for structure/text presence (roles, labels — also catches a11y wiring).
- `javascript_tool` with `getComputedStyle` for exact CSS values (colors, spacing, fonts) — more reliable than
  eyeballing a screenshot. Compare the changed element against an untouched sibling
  (e.g. computed height of a restyled control vs its neighbors — a 3px drift is invisible
  in a screenshot and obvious in `offsetHeight`).
- `computer` (click, type) and `form_input` to walk the real interaction path — the class of shipped
  bug where the label lies ("Download" that navigates, a filter that ignores a toggle).

## 4. The three passes beyond default desktop

1. **Mobile**: `resize_window` preset `mobile` (reset with `desktop` after) — past shipped bugs: `100vw` scrollbar
   overflow, missing safe-area insets, canvas wider than viewport.
2. **Fun mode**: toggle it (click the navbar ModeToggle) — every visual change needs an
   answer in both modes; fun-only CSS lives under `:global(html.fun-mode) &`.
3. **Layering**: if the change involves a dialog, dropdown, portal, or sticky element, open
   them _together_ — a portaled menu once shipped hidden behind a dialog (z-index).

`prefers-reduced-motion` can't be emulated by these tools — for new animation, verify the
`@media (prefers-reduced-motion: reduce)` block exists in the SCSS instead.

## 5. Prove it, then clean up

- `computer` with `action: "screenshot"` as evidence in your summary for visual changes.
- `preview_stop` the server when done (frees the port for the user's own session).

Fix → re-check from step 2. Diagnose in source files; `javascript_tool` DOM pokes are lost on
reload.
