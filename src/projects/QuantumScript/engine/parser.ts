import { Sym, isDigit, isLetter } from './chars'
import { QtsCompileError, QtsErrorKind, qtsError } from './errors'
import { stripSource } from './lexer'
import { SourceSpan, StrippedLine, spanAt } from './source'

// The main line has no name of its own; this is what error messages and the scopes panel show.
export const MAIN_FUNCTION_NAME = 'main'

export interface ParsedFunction {
  name: string
  arity: number
  /** Params first, then declared variables — slot index = position. */
  slotNames: string[]
  /** Initial values for the declared slots (slotNames[arity ..]). */
  declInits: bigint[]
  returnSlots: number[]
  stripped: StrippedLine
  /** Code section bounds, as indexes into stripped.text. */
  codeStart: number
  codeEnd: number
  returnSpan: SourceSpan
  nameSpan: SourceSpan
}

export interface ParsedProgram {
  varSize: number
  /** fnIdx 0 is main. */
  functions: ParsedFunction[]
  functionIndex: Map<string, number>
}

function fail(kind: QtsErrorKind, message: string, span: SourceSpan, functionName?: string): never {
  throw new QtsCompileError(qtsError(kind, message, span, functionName))
}

/** The three section-separator periods of a line — exactly 3, or a spanned parse error. */
function sectionPeriods(stripped: StrippedLine): [number, number, number] {
  const periods: number[] = []
  for (let i = 0; i < stripped.text.length; i++) {
    if (stripped.text[i] === Sym.period) periods.push(i)
  }
  if (periods.length > 3) {
    fail(
      QtsErrorKind.missingSections,
      `a line has exactly 3 periods (name.declarations.code.return) — this is period ${periods.length}`,
      spanAt(stripped, periods[3])
    )
  }
  if (periods.length < 3) {
    fail(
      QtsErrorKind.missingSections,
      `a line has exactly 3 periods (name.declarations.code.return) — only found ${periods.length}`,
      spanAt(stripped, stripped.text.length)
    )
  }
  return [periods[0], periods[1], periods[2]]
}

/** Slices [start, end) into varSize-wide letter-only names. */
function readNames(
  stripped: StrippedLine,
  start: number,
  end: number,
  varSize: number,
  misfitKind: QtsErrorKind,
  what: string
): { name: string; span: SourceSpan }[] {
  if ((end - start) % varSize !== 0) {
    fail(
      misfitKind,
      `the ${what} section is ${end - start} chars — not a multiple of the identifier width ${varSize}`,
      spanAt(stripped, start, Math.max(end - start, 1))
    )
  }
  const names: { name: string; span: SourceSpan }[] = []
  for (let i = start; i < end; i += varSize) {
    const name = stripped.text.slice(i, i + varSize)
    const span = spanAt(stripped, i, varSize)
    for (const ch of name) {
      if (!isLetter(ch)) {
        fail(
          QtsErrorKind.illegalCharacter,
          `'${name}' is not a valid name — names use letters only`,
          span
        )
      }
    }
    names.push({ name, span })
  }
  return names
}

interface HeaderScan {
  name: string
  nameSpan: SourceSpan
  params: { name: string; span: SourceSpan }[]
}

function scanMainHeader(
  stripped: StrippedLine,
  headerEnd: number
): HeaderScan & { varSize: number } {
  let i = 0
  while (i < headerEnd && isDigit(stripped.text[i])) i++
  if (i === 0) {
    fail(
      QtsErrorKind.badHeaderSize,
      'the main line must start with the identifier width (a positive integer)',
      spanAt(stripped, 0)
    )
  }
  const varSize = Number(stripped.text.slice(0, i))
  if (varSize <= 0) {
    fail(
      QtsErrorKind.badHeaderSize,
      'the identifier width must be at least 1',
      spanAt(stripped, 0, i)
    )
  }
  const params = readNames(
    stripped,
    i,
    headerEnd,
    varSize,
    QtsErrorKind.badHeaderSize,
    'main parameter'
  )
  return { varSize, name: MAIN_FUNCTION_NAME, nameSpan: spanAt(stripped, 0, i), params }
}

function scanFunctionHeader(
  stripped: StrippedLine,
  headerEnd: number,
  varSize: number
): HeaderScan {
  if (headerEnd < varSize) {
    fail(
      QtsErrorKind.badHeaderSize,
      `a function line starts with a ${varSize}-char name — this one is only ${headerEnd} chars`,
      spanAt(stripped, 0, Math.max(headerEnd, 1))
    )
  }
  const [{ name, span: nameSpan }] = readNames(
    stripped,
    0,
    varSize,
    varSize,
    QtsErrorKind.badHeaderSize,
    'name'
  )
  const params = readNames(
    stripped,
    varSize,
    headerEnd,
    varSize,
    QtsErrorKind.badHeaderSize,
    'parameter'
  )
  return { name, nameSpan, params }
}

/** Declared variables: name, then an optional signed integer (defaults to 0). */
function scanDecls(
  stripped: StrippedLine,
  start: number,
  end: number,
  varSize: number
): { name: string; span: SourceSpan; value: bigint }[] {
  const decls: { name: string; span: SourceSpan; value: bigint }[] = []
  let i = start
  while (i < end) {
    if (end - i < varSize) {
      fail(
        QtsErrorKind.illegalCharacter,
        `declaration cut off — '${stripped.text.slice(i, end)}' is shorter than the identifier width ${varSize}`,
        spanAt(stripped, i, end - i)
      )
    }
    const name = stripped.text.slice(i, i + varSize)
    const span = spanAt(stripped, i, varSize)
    for (const ch of name) {
      if (!isLetter(ch)) {
        fail(
          QtsErrorKind.illegalCharacter,
          `'${name}' is not a valid name — names use letters only`,
          span
        )
      }
    }
    i += varSize
    let value = 0n
    let j = i
    const negative = j < end && stripped.text[j] === Sym.subtract
    if (negative) j++
    let digits = ''
    while (j < end && isDigit(stripped.text[j])) {
      digits += stripped.text[j]
      j++
    }
    if (negative && digits === '') {
      fail(
        QtsErrorKind.illegalCharacter,
        `'-' after '${name}' needs digits — declarations are name-then-integer`,
        spanAt(stripped, i)
      )
    }
    if (digits !== '') value = negative ? -BigInt(digits) : BigInt(digits)
    i = j
    decls.push({ name, span, value })
  }
  return decls
}

export function parseProgram(source: string): ParsedProgram {
  const lines = stripSource(source)
  if (lines.length === 0) {
    fail(QtsErrorKind.missingSections, 'the program is empty — the first line is the main line', {
      line: 0,
      colStart: 0,
      colEnd: 1,
    })
  }

  const bounds = lines.map(sectionPeriods)

  // Pass 1: headers, so function names are all known before decls are checked against them.
  const main = scanMainHeader(lines[0], bounds[0][0])
  const varSize = main.varSize
  const headers: HeaderScan[] = [main]
  const functionIndex = new Map<string, number>()
  for (let fnIdx = 1; fnIdx < lines.length; fnIdx++) {
    const header = scanFunctionHeader(lines[fnIdx], bounds[fnIdx][0], varSize)
    if (functionIndex.has(header.name)) {
      fail(
        QtsErrorKind.duplicateFunction,
        `function '${header.name}' is defined twice`,
        header.nameSpan
      )
    }
    functionIndex.set(header.name, fnIdx)
    headers.push(header)
  }

  // Pass 2: declarations and return names per function.
  const functions: ParsedFunction[] = []
  for (let fnIdx = 0; fnIdx < lines.length; fnIdx++) {
    const stripped = lines[fnIdx]
    const [p0, p1, p2] = bounds[fnIdx]
    const header = headers[fnIdx]
    const decls = scanDecls(stripped, p0 + 1, p1, varSize)

    const slotNames: string[] = []
    const slotIndex = new Map<string, number>()
    const declare = (name: string, span: SourceSpan) => {
      if (slotIndex.has(name)) {
        fail(
          QtsErrorKind.duplicateVariable,
          `variable '${name}' is declared twice`,
          span,
          header.name
        )
      }
      if (functionIndex.has(name)) {
        fail(
          QtsErrorKind.nameCollision,
          `'${name}' is already a function name — variables and functions share a namespace`,
          span,
          header.name
        )
      }
      slotIndex.set(name, slotNames.length)
      slotNames.push(name)
    }
    header.params.forEach(({ name, span }) => declare(name, span))
    decls.forEach(({ name, span }) => declare(name, span))

    const returnSpan = spanAt(stripped, p2 + 1, Math.max(stripped.text.length - p2 - 1, 1))
    const returnNames = readNames(
      stripped,
      p2 + 1,
      stripped.text.length,
      varSize,
      QtsErrorKind.badReturnName,
      'return'
    )
    const returnSlots = returnNames.map(({ name, span }) => {
      const slot = slotIndex.get(name)
      if (slot === undefined) {
        fail(
          QtsErrorKind.badReturnName,
          `return name '${name}' is not a variable of this function`,
          span,
          header.name
        )
      }
      return slot
    })

    functions.push({
      name: header.name,
      arity: header.params.length,
      slotNames,
      declInits: decls.map((d) => d.value),
      returnSlots,
      stripped,
      codeStart: p1 + 1,
      codeEnd: p2,
      returnSpan,
      nameSpan: header.nameSpan,
    })
  }

  return { varSize, functions, functionIndex }
}
