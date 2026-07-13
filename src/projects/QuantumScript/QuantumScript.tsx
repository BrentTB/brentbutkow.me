import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../../components/PageFormatting/PageHeader'
import { PageLayout } from '../../components/PageFormatting/PageLayout'
import { SafeLink } from '../../components/utils/SafeLink'
import { useCopiedFlag } from '../../components/utils/useCopiedFlag'
import { useFunMode } from '../../contexts/useFunMode'
import { DEFAULT_EXAMPLE, QTS_CHEAT_SHEET, QTS_EXAMPLES, QTS_GITHUB_URL } from './data'
import { SourceSpan } from './engine/source'
import { ArgsInput } from './components/ArgsInput/ArgsInput'
import { Editor } from './components/Editor/Editor'
import { ExampleGallery } from './components/ExampleGallery/ExampleGallery'
import { OutputConsole } from './components/OutputConsole/OutputConsole'
import { ScopesPanel } from './components/ScopesPanel/ScopesPanel'
import { StackDepthGraph } from './components/StackDepthGraph/StackDepthGraph'
import { Toolbar } from './components/Toolbar/Toolbar'
import { QtsExample, RunStatus } from './quantum-script.types'
import { decodeShareHash, encodeShareHash } from './qts-url'
import { MAX_SPEED, useQuantumScript } from './useQuantumScript'
import styles from './QuantumScript.module.scss'

// Below this speed the current-instruction highlight is followable; above it it's a blur.
const HIGHLIGHT_SPEED_CEILING = 2_000

export function QuantumScript() {
  const { isFunMode } = useFunMode()
  const [source, setSource] = useState(DEFAULT_EXAMPLE.source)
  const [argsText, setArgsText] = useState(DEFAULT_EXAMPLE.argsText)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const {
    view,
    series,
    compileError,
    program,
    argsError,
    speed,
    setSpeed,
    run,
    pause,
    stepOnce,
    reset,
  } = useQuantumScript(source, argsText)

  // A share link recreates the exact editor state, once, on mount.
  const didHydrate = useRef(false)
  useEffect(() => {
    if (didHydrate.current) return
    didHydrate.current = true
    decodeShareHash(window.location.hash).then((payload) => {
      if (payload === null) return
      setSource(payload.source)
      setArgsText(payload.argsText)
    })
  }, [])

  const functionNames = useMemo(
    () => new Set(program === null ? [] : program.functions.slice(1).map((fn) => fn.name)),
    [program]
  )

  const activeExampleId =
    QTS_EXAMPLES.find((e) => e.source === source && e.argsText === argsText)?.id ?? null

  const loadExample = useCallback((example: QtsExample) => {
    setSource(example.source)
    setArgsText(example.argsText)
  }, [])

  const [shareCopied, flashShare] = useCopiedFlag()
  const share = useCallback(
    () =>
      flashShare(async () => {
        const hash = await encodeShareHash({ source, argsText })
        window.history.replaceState(null, '', hash)
        if (!navigator.clipboard?.writeText) return false
        try {
          await navigator.clipboard.writeText(window.location.href)
          return true
        } catch {
          return false
        }
      }),
    [argsText, flashShare, source]
  )

  const locate = useCallback((span: SourceSpan) => {
    const el = textareaRef.current
    if (el === null) return
    const lines = el.value.split('\n')
    let offset = 0
    for (let i = 0; i < span.line && i < lines.length; i++) offset += lines[i].length + 1
    const start = offset + span.colStart
    el.focus()
    el.setSelectionRange(start, Math.max(start + 1, offset + span.colEnd))
  }, [])

  const displayError = compileError ?? view.runtimeError
  const showActiveSpan =
    view.status === RunStatus.paused ||
    (view.status === RunStatus.running && speed !== MAX_SPEED && speed <= HIGHLIGHT_SPEED_CEILING)

  const githubLink = (
    <SafeLink href={QTS_GITHUB_URL} className={styles.link}>
      recursion-only language
    </SafeLink>
  )

  return (
    <PageLayout>
      <PageHeader title="QuantumScript">
        {isFunMode ? (
          <>
            A language with no loops, no literals in code, and one control structure. The original
            C++ interpreter died at 3,700 stack frames - this VM keeps a red line there so you can
            watch programs sail past it.
          </>
        ) : (
          <>
            A bytecode VM and step-debugger for my {githubLink}, rebuilt to run a million stack
            frames deep in your browser.
          </>
        )}
      </PageHeader>

      <div className={styles.body}>
        <div className={styles.controls}>
          <Toolbar
            status={view.status}
            canRun={compileError === null && argsError === null}
            speed={speed}
            shareCopied={shareCopied}
            onRun={run}
            onPause={pause}
            onStep={stepOnce}
            onReset={reset}
            onSpeed={setSpeed}
            onShare={share}
          />
          <ArgsInput value={argsText} onChange={setArgsText} error={argsError} />
        </div>

        <div className={styles.workbench}>
          <div className={styles.left}>
            <Editor
              value={source}
              onChange={setSource}
              functionNames={functionNames}
              varSize={program?.varSize ?? null}
              errorSpan={displayError?.span ?? null}
              activeSpan={showActiveSpan ? view.currentSpan : null}
              textareaRef={textareaRef}
            />
            <OutputConsole
              status={view.status}
              output={view.output}
              outputDropped={view.outputDropped}
              error={displayError}
              exitCode={view.exitCode}
              instructionCount={view.instructionCount}
              onLocate={locate}
            />
          </div>
          <div className={styles.right}>
            <StackDepthGraph
              series={series}
              sampleCount={series.count()}
              depth={view.depth}
              peakDepth={view.peakDepth}
              instructionCount={view.instructionCount}
              isFunMode={isFunMode}
            />
            <ScopesPanel
              status={view.status}
              frames={view.frames}
              trail={view.trail}
              depth={view.depth}
              tape={view.tape}
              tapeSize={view.tapeSize}
            />
          </div>
        </div>

        <details className={styles.cheatSheet}>
          <summary>How to read QuantumScript</summary>
          <p className={styles.cheatIntro}>
            Line 1 is the program; every other line is a function. Numbers exist only in the
            declarations section - a digit in code is a compile error. Recursion is the only loop.
          </p>
          <dl className={styles.cheatList}>
            {QTS_CHEAT_SHEET.map(({ symbol, meaning }) => (
              <div key={symbol} className={styles.cheatRow}>
                <dt>
                  <code>{symbol}</code>
                </dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </details>

        <ExampleGallery examples={QTS_EXAMPLES} activeId={activeExampleId} onLoad={loadExample} />

        <p className={styles.credit}>
          The original C++ interpreter is at{' '}
          <SafeLink href={QTS_GITHUB_URL} className={styles.link}>
            github.com/BrentTB/QuantumScript
          </SafeLink>
          . Same language, same semantics - the stack just moved to the heap.
        </p>
      </div>
    </PageLayout>
  )
}
