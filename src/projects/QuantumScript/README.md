# QuantumScript engine

A resumable bytecode VM + playground for [QuantumScript](https://github.com/BrentTB/QuantumScript),
the recursion-only esolang. The original C++ interpreter evaluates via native recursion and dies at
~3700 call depth; this VM keeps an explicit heap stack, so the ceiling is memory (millions of
frames) and execution can pause/resume via `step(budget)`.

**Identity rule:** semantics stay cursed. No loops, no literals in code, no inline-branching
conditionals. Tooling gets good; the language stays weird.

Pipeline: `lexer` (tokens with original-coordinate spans; stripping happens here) → `parser`
(sections, headers, decls, returns, name/slot tables) → `compiler` (linear prefix grammar →
`Instr[]` + span table, static checks) → `vm` (one dispatch loop, zero native recursion).
`reference-interpreter.ts` is a test-only faithful recursive port of the C++ — the fuzz oracle.
Values are BigInt-only (arbitrary precision is one of the original TODO upgrades).

## Normative grammar

The original grammar was defined by one C++ implementation, undefined behavior included. This
engine implements a normative version: identical for every valid program, a spanned error where
the C++ was undefined.

```
program    := main-line ('\n' function-line)*        # comments (#…EOL), spaces, tabs, \r stripped
main-line  := width param* '.' decl* '.' code '.' return
function   := name param* '.' decl* '.' code '.' return
width      := integer ≥ 1                            # identifier width N for the whole program
name/param := exactly N letters (a-z, A-Z)
decl       := name signed-integer?                   # the ONLY place numeric literals exist
return     := name*                                  # k names = k return values (0 names yields 0)

code       := expr*                                  # each top-level value is discarded
expr       := name                                   # variable read — or function call:
            | name expr…                             #   args gather greedily until arity is met
            | ('+'|'-'|'*'|'/'|'%') target expr expr # target = expr op expr; assigns AND yields
            | '=' target expr                        # assigns and yields
            | ('@'|'$') expr                         # print number / code point; yields the value
            | ('>'|'<') expr expr* (':' expr*)? '|'  # if >0 / if ≤0; yields the taken branch's
            |                                        #   last value, 0 if that branch is empty
            | '_' expr                               # tape read (upgrade)
target     := name | '_' expr                        # tape-target index evaluates before the RHS
```

Scope is strictly per-frame: only the current frame's variables exist — no globals, no lexical
capture. Functions and variables share one namespace (collisions are compile errors). Missing CLI
args read 0; excess args are ignored. Main's first return value is the exit code.

## Divergences from the C++ (all superset-or-better-error, except two documented upgrades)

| Case                                    | C++ behavior                       | This engine                              | Breaks old code?                         |
| --------------------------------------- | ---------------------------------- | ---------------------------------------- | ---------------------------------------- |
| Tabs / `\r`                             | undefined (only `' '` stripped)    | stripped like spaces                     | No (superset)                            |
| Blank lines                             | corrupts the function index map    | ignored                                  | No (superset)                            |
| ≠ 3 periods per line                    | UB (middle periods swallowed)      | `missingSections` + span                 | No (was broken)                          |
| Section length not a multiple of N      | silent misread                     | parse error + span                       | No (was broken)                          |
| Duplicate names, fn-var collision       | silent corruption or use-time exit | compile error                            | No (README calls these invalid)          |
| Undeclared return name                  | silently 0 (and created)           | `badReturnName` at compile               | Theoretical only                         |
| Trailing junk after the 1st return name | ignored                            | meaningful (multi-return upgrade)        | **The one real edge** — no known program |
| `$` with value <0 or >255               | `(char)` truncation                | Unicode code point 0..0x10FFFF, or error | Only programs printing >255              |
| i64 overflow                            | wraps (UB)                         | arbitrary precision (BigInt)             | Only overflow-dependent code             |
| div/mod by zero                         | SIGFPE crash                       | `QtsError` with span                     | No                                       |
| Decls like `a-45-5`                     | garbage map keys                   | parse error                              | No (was broken)                          |
| Deeply nested expressions               | native-stack crash                 | `nestingTooDeep` at compile              | No                                       |

## Language upgrades (the original README's TODO list, in-keeping)

- **Error classes with line/char pointers** — every parse/compile/runtime error carries
  `{kind, message, span, functionName}` in original source coordinates.
- **The tape** (`_`) — one program-global integer-indexed array. `_<expr>` reads a cell (default 0,
  negative indexes fine); in target position it writes (`=_ib`, `+_i_io`). Occupies previously
  invalid syntax, so no existing program changes meaning. Recursion plus one global tape is a
  Turing machine wearing a lab coat.
- **Multiple return values** — the return section lists k names back-to-back. Argument gathering
  consumes full tuples left-to-right; over/undershooting the callee's arity is a compile-time
  `arityMismatch`. Single-value contexts take the first value.
- **Arbitrary-precision numbers** — BigInt semantics; `/` and `%` truncate toward zero like C++.

## Determinism contract

Pure `step(n)`: fixed per-instruction cost, no host time or randomness, no I/O beyond the drained
output buffer. Any partition of step budgets yields identical outputs, states, and instruction
counts (property-tested in `golden.test.ts`). This is the sandboxed bot-execution core planned for
Proxy War phase 3. The ESLint determinism fence covers `engine/**`.
