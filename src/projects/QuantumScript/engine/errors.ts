import { SourceSpan } from './source'

export const QtsErrorKind = {
  // parse/compile
  missingSections: 'missingSections',
  badHeaderSize: 'badHeaderSize',
  illegalCharacter: 'illegalCharacter',
  numberInCode: 'numberInCode',
  duplicateFunction: 'duplicateFunction',
  duplicateVariable: 'duplicateVariable',
  nameCollision: 'nameCollision',
  unbalancedIf: 'unbalancedIf',
  danglingElse: 'danglingElse',
  unknownIdentifier: 'unknownIdentifier',
  targetNotAVariable: 'targetNotAVariable',
  badReturnName: 'badReturnName',
  arityMismatch: 'arityMismatch',
  unexpectedEnd: 'unexpectedEnd',
  nestingTooDeep: 'nestingTooDeep',
  // runtime
  divisionByZero: 'divisionByZero',
  moduloByZero: 'moduloByZero',
  charOutOfRange: 'charOutOfRange',
  depthLimit: 'depthLimit',
  operandStackLimit: 'operandStackLimit',
  outputLimit: 'outputLimit',
  tapeLimit: 'tapeLimit',
} as const
export type QtsErrorKind = (typeof QtsErrorKind)[keyof typeof QtsErrorKind]

export interface QtsError {
  kind: QtsErrorKind
  message: string
  span: SourceSpan
  functionName?: string
}

export function qtsError(
  kind: QtsErrorKind,
  message: string,
  span: SourceSpan,
  functionName?: string
): QtsError {
  return functionName === undefined
    ? { kind, message, span }
    : { kind, message, span, functionName }
}

// Parse/compile failures propagate as this exception; tryCompile() catches it at the API boundary.
export class QtsCompileError extends Error {
  readonly qts: QtsError
  constructor(qts: QtsError) {
    super(qts.message)
    this.name = 'QtsCompileError'
    this.qts = qts
  }
}

/** One-line human rendering: "unknownIdentifier at line 3, col 5 in fb: ..." (1-based positions). */
export function formatQtsError(error: QtsError): string {
  const where = `line ${error.span.line + 1}, col ${error.span.colStart + 1}`
  const scope = error.functionName ? ` in ${error.functionName}` : ''
  return `${error.kind} at ${where}${scope}: ${error.message}`
}
