import { KeyboardEvent, ReactNode, RefObject, UIEvent, useMemo, useRef } from 'react'
import { Sym } from '../../engine/chars'
import { SourceSpan } from '../../engine/source'
import { Token, TokenKind, lexSource } from '../../engine/lexer'
import styles from './Editor.module.scss'

interface EditorProps {
  value: string
  onChange: (value: string) => void
  /** Known function names (from the last successful parse) — colored as calls. */
  functionNames: ReadonlySet<string>
  /** Identifier width from the last successful parse; null while the header doesn't parse. */
  varSize: number | null
  /** Compile or runtime error location — squiggled. */
  errorSpan: SourceSpan | null
  /** Next instruction while paused/stepping — highlighted. */
  activeSpan: SourceSpan | null
  textareaRef: RefObject<HTMLTextAreaElement>
}

const IF_SYMBOLS = new Set<string>([Sym.ifGreater, Sym.ifLess, Sym.elseBranch, Sym.endIf])
const PRINT_SYMBOLS = new Set<string>([Sym.printNum, Sym.printChr])

function tokenClass(token: Token, functionNames: ReadonlySet<string>): string {
  switch (token.kind) {
    case TokenKind.comment:
      return styles.comment
    case TokenKind.digits:
      return styles.number
    case TokenKind.period:
      return styles.period
    case TokenKind.unknown:
      return styles.unknown
    case TokenKind.letters:
      return functionNames.has(token.text) ? styles.fn : styles.name
    case TokenKind.symbol:
      if (IF_SYMBOLS.has(token.text)) return styles.branch
      if (PRINT_SYMBOLS.has(token.text)) return styles.print
      if (token.text === Sym.tape) return styles.tape
      return styles.operator
  }
}

/** Splits a letters run into identifier-width chunks so calls color separately from variables. */
function lettersPieces(token: Token, varSize: number | null, functionNames: ReadonlySet<string>) {
  if (varSize === null || token.text.length <= varSize) {
    return [{ text: token.text, className: tokenClass(token, functionNames) }]
  }
  const pieces: { text: string; className: string }[] = []
  for (let i = 0; i < token.text.length; i += varSize) {
    const chunk = token.text.slice(i, i + varSize)
    pieces.push({
      text: chunk,
      className: functionNames.has(chunk) ? styles.fn : styles.name,
    })
  }
  return pieces
}

/** One transparent layer with only [colStart, colEnd) of one line marked — active/error overlays. */
function markLayer(value: string, span: SourceSpan, className: string): ReactNode[] {
  const lines = value.split('\n')
  const nodes: ReactNode[] = []
  lines.forEach((line, i) => {
    if (i > 0) nodes.push('\n')
    if (i !== span.line) {
      nodes.push(line)
      return
    }
    const start = Math.min(span.colStart, line.length)
    const end = Math.min(Math.max(span.colEnd, start + 1), Math.max(line.length, start + 1))
    nodes.push(line.slice(0, start))
    nodes.push(
      <mark key={`m${i}`} className={className}>
        {line.slice(start, end) || ' '}
      </mark>
    )
    nodes.push(line.slice(end))
  })
  return nodes
}

export function Editor({
  value,
  onChange,
  functionNames,
  varSize,
  errorSpan,
  activeSpan,
  textareaRef,
}: EditorProps) {
  const highlightRef = useRef<HTMLPreElement>(null)
  const marksRef = useRef<HTMLPreElement>(null)
  const gutterRef = useRef<HTMLDivElement>(null)

  const highlighted = useMemo(() => {
    const nodes: ReactNode[] = []
    const rawLines = value.split('\n')
    lexSource(value).forEach((tokens, lineIdx) => {
      if (lineIdx > 0) nodes.push('\n')
      const raw = rawLines[lineIdx]
      let col = 0
      tokens.forEach((token, t) => {
        if (token.span.colStart > col) nodes.push(raw.slice(col, token.span.colStart))
        const pieces =
          token.kind === TokenKind.letters
            ? lettersPieces(token, varSize, functionNames)
            : [{ text: token.text, className: tokenClass(token, functionNames) }]
        pieces.forEach((piece, p) => {
          nodes.push(
            <span key={`${lineIdx}-${t}-${p}`} className={piece.className}>
              {piece.text}
            </span>
          )
        })
        col = token.span.colEnd
      })
      if (col < raw.length) nodes.push(raw.slice(col))
    })
    return nodes
  }, [value, varSize, functionNames])

  const lineCount = value.split('\n').length

  const syncScroll = (e: UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget
    for (const layer of [highlightRef.current, marksRef.current]) {
      if (layer) {
        layer.scrollTop = scrollTop
        layer.scrollLeft = scrollLeft
      }
    }
    if (gutterRef.current) gutterRef.current.scrollTop = scrollTop
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Tab indents (the language ignores whitespace); Escape releases focus for keyboard users.
    if (e.key === 'Escape') {
      e.currentTarget.blur()
      return
    }
    if (e.key !== 'Tab') return
    e.preventDefault()
    const el = e.currentTarget
    const { selectionStart, selectionEnd } = el
    onChange(value.slice(0, selectionStart) + '  ' + value.slice(selectionEnd))
    requestAnimationFrame(() => {
      el.selectionStart = el.selectionEnd = selectionStart + 2
    })
  }

  const marks = errorSpan
    ? markLayer(value, errorSpan, styles.squiggle)
    : activeSpan
      ? markLayer(value, activeSpan, styles.active)
      : null

  return (
    <div className={styles.editor}>
      <div ref={gutterRef} className={styles.gutter} aria-hidden="true">
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>
      <div className={styles.stack}>
        <pre ref={highlightRef} className={styles.highlight} aria-hidden="true">
          {highlighted}
          {'\n'}
        </pre>
        <pre ref={marksRef} className={styles.marks} aria-hidden="true">
          {marks}
          {'\n'}
        </pre>
        <textarea
          ref={textareaRef}
          className={styles.input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          onKeyDown={onKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          wrap="off"
          aria-label="QuantumScript source code. Tab inserts spaces; press Escape to move focus out."
        />
      </div>
    </div>
  )
}
