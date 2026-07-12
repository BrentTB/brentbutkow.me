import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import tseslint from 'typescript-eslint'

// Shared no-restricted-syntax entries — the rule's options are monolithic, so file-scope
// overrides re-list the entries that still apply.
const magicStringUnion = {
  selector: `TSTypeAliasDeclaration > TSUnionType:has(TSLiteralType > Literal[raw=/^['"]/])`,
  message:
    'Magic-string union type. Define a `const` object and derive the type from it so the ' +
    'values are also runtime identifiers (see CLAUDE.md "No magic-string union types").',
}
const noDefaultExport = {
  selector: 'ExportDefaultDeclaration',
  message: 'Named exports only — no `default` (see CLAUDE.md "Named exports only").',
}
// Raw <a> in JSX — same-page hash anchors (href="#...") are fine; everything else goes through
// SafeLink (external, auto target=_blank + rel) or Router <Link> (internal).
const rawAnchor = {
  selector:
    `JSXOpeningElement[name.name='a']` +
    `:not(:has(JSXAttribute[name.name='href'] Literal[value=/^#/]))` +
    `:not(:has(JSXAttribute[name.name='href'] TemplateLiteral[quasis.0.value.raw=/^#/]))`,
  message:
    'Raw <a> in JSX. External links use SafeLink; internal links use Router <Link> ' +
    '(see CLAUDE.md "External links via SafeLink").',
}

// Determinism-fence building blocks, shared by the game-engine overrides below.
const wallClockAndRandomBans = [
  {
    object: 'Math',
    property: 'random',
    message: 'Non-deterministic in the engine — use the seeded rng instead.',
  },
  {
    object: 'Date',
    property: 'now',
    message: 'Wall-clock breaks determinism in the engine — thread time through state/dt.',
  },
  {
    object: 'performance',
    property: 'now',
    message: 'Wall-clock breaks determinism in the engine — thread time through state/dt.',
  },
]
const newDateBan = {
  selector: `NewExpression[callee.name='Date']`,
  message: 'Wall-clock breaks determinism in the engine — thread time through state/dt.',
}
// Implementation-approximated per IEEE 754 — results can differ across browsers/CPUs.
const approximateMathBans = [
  'sin',
  'cos',
  'tan',
  'atan',
  'atan2',
  'asin',
  'acos',
  'pow',
  'exp',
  'log',
  'hypot',
].map((property) => ({
  object: 'Math',
  property,
  message:
    'Implementation-approximated — can differ across browsers and break shared replays. ' +
    'Use engine/math/det-trig.ts (or restructure around sqrt/abs/floor, which are exact).',
}))

export default tseslint.config(
  { ignores: ['dist'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      // autoFocus is deliberate UX on single-purpose screens (admin login) — not a blanket a11y win.
      'jsx-a11y/no-autofocus': 'off',
      'no-restricted-syntax': ['error', magicStringUnion, noDefaultExport, rawAnchor],
    },
  },
  {
    // SafeLink is the one place a raw non-hash anchor is rendered.
    files: ['**/components/utils/SafeLink.tsx'],
    rules: {
      'no-restricted-syntax': ['error', magicStringUnion, noDefaultExport],
    },
  },
  {
    // Tooling configs (Vite, etc.) — the tool API requires a default export.
    files: ['*.config.{js,ts}'],
    rules: {
      'no-restricted-syntax': ['error', magicStringUnion],
    },
  },
  {
    // Game engine must stay deterministic: no wall-clock / unseeded randomness. Use the seeded rng
    // and thread time through state (the engine contract is pure (state, dt) -> state).
    files: ['**/projects/NullSpace/engine/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': ['error', ...wallClockAndRandomBans],
      'no-restricted-syntax': ['error', magicStringUnion, noDefaultExport, newDateBan],
    },
  },
  {
    // Proxy War promises cross-browser shared replays, so its fence is stricter than Null Space's:
    // wall-clock/randomness bans PLUS the implementation-approximated Math functions (sin/cos/...)
    // whose results differ across engines. House bots are part of the sim — same fence.
    files: ['**/projects/ProxyWar/engine/**/*.{ts,tsx}', '**/projects/ProxyWar/bots/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': ['error', ...wallClockAndRandomBans, ...approximateMathBans],
      'no-restricted-syntax': ['error', magicStringUnion, noDefaultExport, newDateBan],
    },
  },
  {
    // det-trig's tests are the tolerance oracle: they compare the deterministic polynomials
    // against Math.* — the one place the approximate set is legitimately read inside the fence.
    files: ['**/projects/ProxyWar/engine/math/det-trig.test.ts'],
    rules: {
      'no-restricted-properties': ['error', ...wallClockAndRandomBans],
    },
  },
  {
    // The rng module is the one seam where wall-clock entropy legitimately enters — it seeds the
    // generator at session start (tests pin it via setSessionSeed). Everything downstream is seeded.
    files: ['**/projects/NullSpace/engine/math/random.ts'],
    rules: { 'no-restricted-properties': 'off' },
  }
)
