import {
  COUNTDOWN,
  DIVMOD,
  FIBONACCI,
  GCD_LCM,
  HELLO_WORLD,
  MEMO_FIB,
  PRIME_CHECKER,
} from './engine/fixtures'
import { QtsExample } from './quantum-script.types'

export const QTS_GITHUB_URL = 'https://github.com/BrentTB/QuantumScript'

/** Where the original C++ interpreter's native stack gave out — the graph's red hairline. */
export const OLD_INTERPRETER_DEATH_DEPTH = 3700

/** Visible console text is ring-capped; older output is dropped with a notice. */
export const OUTPUT_VIEW_CAP = 60_000

export const QTS_EXAMPLES: QtsExample[] = [
  {
    id: 'hello-world',
    title: 'Hello World',
    blurb:
      'No string literals, no number literals in code - every character is a declared variable, printed one $ at a time.',
    source: HELLO_WORLD,
    argsText: '',
  },
  {
    id: 'fibonacci',
    title: 'Fibonacci',
    blurb:
      'Pass how many terms you want. Leave it blank and you get six - a missing argument reads as 0, so the program cannot tell "no input" from an explicit 0.',
    source: FIBONACCI,
    argsText: '8',
  },
  {
    id: 'gcd-lcm',
    title: 'GCD / LCM',
    blurb: 'Euclid’s algorithm, which was basically written for a recursion-only language.',
    source: GCD_LCM,
    argsText: '12 18',
  },
  {
    id: 'prime-checker',
    title: 'Prime checker — the victory lap',
    blurb:
      'The exact program the C++ interpreter could only run up to about 3,700 before its stack died. Watch it sail past the red line.',
    source: PRIME_CHECKER,
    argsText: '100003',
    note: 'try 1000003 for ~1M frames deep (about 250 MB of memory)',
  },
  {
    id: 'stack-bomb',
    title: 'Stack bomb',
    blurb: 'A countdown whose only job is to go deep. One million stack frames, on purpose.',
    source: COUNTDOWN,
    argsText: '1000000',
    note: 'allocates ~1M frames — fine on desktop, heavy on older phones',
  },
  {
    id: 'memo-fib',
    title: 'Memoized Fibonacci',
    blurb:
      'The tape upgrade: one global array, written with =_nr. Recursion plus memoization, still no loops. Try 200 - the numbers just keep growing.',
    source: MEMO_FIB,
    argsText: '90',
  },
  {
    id: 'divmod',
    title: 'Divmod',
    blurb:
      'The multi-return upgrade: dv returns two values and both flow straight into the next call’s arguments.',
    source: DIVMOD,
    argsText: '17 5',
  },
]

export const DEFAULT_EXAMPLE = QTS_EXAMPLES[0]

// The compact operator reference rendered under the editor.
export const QTS_CHEAT_SHEET: { symbol: string; meaning: string }[] = [
  { symbol: '1abc.x4y.CODE.x', meaning: 'a line: width+params . declarations . code . return' },
  { symbol: '+abc', meaning: 'a = b + c (also -, *, /, %). Assigns and yields the value' },
  { symbol: '=ab', meaning: 'a = b' },
  { symbol: '@a  $a', meaning: 'print a as a number / as a character' },
  {
    symbol: '>a…|  <a…:…|',
    meaning: 'if a > 0 / if a ≤ 0, with an optional : else. Yields its last value',
  },
  {
    symbol: 'fab',
    meaning: 'call f with a and b (functions are one line each; recursion is the only loop)',
  },
  { symbol: '_a  =_ab', meaning: 'read / write the global tape at index a' },
]
