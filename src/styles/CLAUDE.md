# src/styles/CLAUDE.md

Styling & polish. See [src/CLAUDE.md](../CLAUDE.md) for the Fun toggle (CSS hook = `html.fun-mode`).

- **Design tokens**: CSS custom properties in `:root` in [src/index.scss](../index.scss). **Refined-dark,
  editorial-technical** look — deep ink palette (`--bg`, `--surface`, `--border`) + a single **warm-gold
  accent** (`--accent`; use `rgba(var(--accent-rgb), 0.x)` for alpha, never hard-code). Type: **IBM Plex Sans**
  for headings + body (`--font-display` = `--font-body`; headings just heavier 600/700, tighter tracking),
  **IBM Plex Mono** (`--font-mono`) for eyebrows/nav/metadata/labels. No separate display typeface.
  Atmosphere = one radial glow + a fixed film-grain overlay (`body::before`). Use the variables — don't hard-code colors or fonts.
- **Shared SCSS**: [styles/\_shared.scss](_shared.scss), via `@use '../../styles/shared' as *;`. Build controls from its
  mixins rather than writing button or field styles by hand: `bar-button` (any ordinary button), `primary-pill` (the one
  filled button in a group), `quiet-pill` (small secondary actions), `segmented-pills` (single-select groups, lit by
  `aria-checked` or `aria-pressed`), `field-box` (inputs), `tool-bar` (the panel a page's controls sit in) and
  `control-label`. Those are for pages that are tools, such as Pixel World and ASCII Art. It also has `focus-ring`, the `compact-viewport`/`compact-landscape` breakpoints and the keyframes.
- **A one-off feature draws its controls from its own material**, on top of `bare-button`: the exploded view closes with a
  `</page>` tag, the maze's door is made of its wall characters, load shedding has breakers. No rounded outlined panel
  with pills in it. Only where the idea fits the feature, and sparingly: a plain button beats a forced one. `over-anything`
  keeps text readable over a moving scene without a panel, and `--patina` is the second colour where gold is taken.
- **Controls take `--border-control`** (hover: `--border-control-hover`), so their edges stay visible on the near-black
  page. `--border` and `--border-strong` are for rules and panels.
- **Control labels are sentence case in the body font.** No tracked uppercase mono labels, mono button text, or cards
  with a tinted fill and a coloured left edge. Mono is for paths, codes, dates in rails and things that really are code.
  Group with a hairline rule before reaching for a box. Exempt on purpose: Null Space's in-game HUD and the Malicious UX
  museum labels.
- **Responsive**: `.shell` ([App.module.scss](../App.module.scss)) caps width; Navbar collapses to a hamburger under 1120px. Mobile-first.
- **Accessibility**: semantic elements, real `<button>`s, `aria-label`/`aria-expanded`/`aria-checked`/`role="switch"`
  (see ModeToggle, Navbar, ToggleableSection). Maintain this bar on new interactive elements.
