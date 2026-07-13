// Golden .qts programs as constants — the single source shared by the golden tests AND the
// playground's example gallery. Sources are verbatim from the original README/repo (spacing and
// comments included, so the goldens also exercise stripping).

export const HELLO_WORLD = `1.h72e101l108o111s32w87r114d100x33p10.$h$e$l$l$o$s$w$o$r$l$d$x$p.`

const MULTIPLY_THREE = `2in.ab4bc5.@aaabbcin.
aaxbcdqw..*xbcdxb*xbxbqw.xb`

export const GCD_LCM = `3 ina inb. spc32 end10.@gcd ina inb $spc @lcm ina inb $end.  # spacing has been added for readability
gcd ina inb.. =inb <inb ina:gcd inb %ina ina inb|.inb        # equivalent to: int gcd(int a, int b) { return b==0 ? a : gcd(b, a%b); }
lcm ina inb.var. *var ina inb /var var gcd ina inb.var       # equivalent to: int lcm(int a, int b) { return a*b / gcd(a,b); }`

export const FIBONACCI = `2 nt . on 1  sx 6  nl 10  zz . < nt = nt sx |  fb nt on on  $ nl . zz # Spaces are added for clarity
fb kk aa bb . on 1  sp 32  nx  km . @ aa  - km kk on  > km  $ sp  fb km bb  + nx aa bb | .`

const IF_AS_VALUE = `1.a1b2c3.@>abc:cb|.`

const IF_BODY_SEQUENCE = `1.a5.>cababa|.
bz..@z.
cz.f4.-zzf.z`

export const PRIME_CHECKER = `1p..>xpT:F|.                             # a result of 1 means true, zero means false
F.N78o111t116s32.$N$o$t$sT.              # prints the string 'Not' and calls the next print function
T.P80r114i105m109e101n10.$P$r$i$m$e$n.   # prints the string 'Prime'
xp.o1z0g.-gpo=p<gz:qpo|.p                # if p is less than or equal to one, return zero, else call prime helper function, 'q'
ypi.tz0r.%tpi=r<tz:qpi|.r                # the prime function. if p%i != 0, return 0, or else call function 'q' to increment i
qpi.vo1t2as.+aio*vit-spv=v<so:ypa|.v     # if i > p/2, return one, else call the prime function with i incremented by 1`

// The stack bomb: recursion n frames deep with no work but the descent — the depth-graph demo.
export const COUNTDOWN = `1n..cn.       # count n down to zero, one stack frame at a time
cx.o1z.<x:c-zxo|.                       # c(x): if x <= 0 stop, else c(x-1)`

// Tape upgrade: memoized Fibonacci — recursion plus memoization, still no loops.
export const MEMO_FIB = `1n.z10.@fn$z.                # fib(n), memoized on the tape
fn.o1t2rz.=r<-znto:>_n_n:+rf-znof-znt=_nr||.r         # f(n): n<=2 -> 1, else memo _n or f(n-1)+f(n-2)`

// Multi-return upgrade: dv returns quotient AND remainder; both feed pr's two parameters.
export const DIVMOD = `2inab.nl10.prdvinab$nl.        # print divmod(in, ab)
dvaabb.qqrr./qqaabb%rraabb.qqrr                       # dv returns two values
praabb.sp32.@aa$sp@bb.                                # pr prints its two inputs`

export interface GoldenCase {
  name: string
  source: string
  args: bigint[]
  expectedOutput: string
  expectedExit: bigint
  /** The reference oracle implements the original language only — upgrade fixtures opt out. */
  inReferenceLanguage: boolean
}

export const GOLDEN_CASES: GoldenCase[] = [
  {
    name: 'hello world',
    source: HELLO_WORLD,
    args: [],
    expectedOutput: 'Hello World!\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'multiply three (arg 3)',
    source: MULTIPLY_THREE,
    args: [3n],
    expectedOutput: '60',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'gcd/lcm (12, 18)',
    source: GCD_LCM,
    args: [12n, 18n],
    expectedOutput: '6 36\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'fibonacci (arg 8)',
    source: FIBONACCI,
    args: [8n],
    expectedOutput: '1 1 2 3 5 8 13 21\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'fibonacci (no args — six default terms)',
    source: FIBONACCI,
    args: [],
    expectedOutput: '1 1 2 3 5 8\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'if as a value',
    source: IF_AS_VALUE,
    args: [],
    expectedOutput: '3',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'if body sequence',
    source: IF_BODY_SEQUENCE,
    args: [],
    expectedOutput: '55',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'prime checker (97)',
    source: PRIME_CHECKER,
    args: [97n],
    expectedOutput: 'Prime\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'prime checker (91)',
    source: PRIME_CHECKER,
    args: [91n],
    expectedOutput: 'Not Prime\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'prime checker (2)',
    source: PRIME_CHECKER,
    args: [2n],
    expectedOutput: 'Prime\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'prime checker (1)',
    source: PRIME_CHECKER,
    args: [1n],
    expectedOutput: 'Not Prime\n',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'countdown (5)',
    source: COUNTDOWN,
    args: [5n],
    expectedOutput: '',
    expectedExit: 0n,
    inReferenceLanguage: true,
  },
  {
    name: 'memoized fibonacci (10) — tape upgrade',
    source: MEMO_FIB,
    args: [10n],
    expectedOutput: '55\n',
    expectedExit: 0n,
    inReferenceLanguage: false,
  },
  {
    name: 'divmod (17, 5) — multi-return upgrade',
    source: DIVMOD,
    args: [17n, 5n],
    expectedOutput: '3 2\n',
    expectedExit: 0n,
    inReferenceLanguage: false,
  },
]
