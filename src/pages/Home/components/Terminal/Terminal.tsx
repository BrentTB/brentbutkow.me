import { isTypingTarget } from '../../../../components/utils/is-typing-target'
import { KeyboardEvent, useCallback, useEffect, useRef, useState } from 'react'
import styles from './Terminal.module.scss'
import { useFunMode } from '../../../../contexts/useFunMode'
import { TERMINAL_PROMPT } from '../../../../data/terminal-prompt'
import { SwitchToFun } from '../../../../components/CheatHud/SwitchToFun'
import { TRAIN_DURATION_MS } from './ascii'
import { cascadeTiming } from './terminal-cascade'
import { useMatrixRain } from './useMatrixRain'
import { TerminalLineKind, TerminalMode, useTerminal } from './useTerminal'

/**
 * A computed length in pixels, or zero. `column-gap` reads back as `normal` when it has not been set, and
 * `parseFloat` turns that into NaN, which then poisons every number downstream of it.
 */
function px(value: string): number {
  const length = parseFloat(value)
  return Number.isFinite(length) ? length : 0
}

/** Pixels kept clear past the end of the line, so the caret is never flush against the edge. */
const CARET_ROOM = 2

export function Terminal() {
  const sectionRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // The greyed completion is drawn in an overlay of its own, which has no reason to scroll on its own and
  // every reason to scroll exactly as far as the input under it.
  const ghostRef = useRef<HTMLSpanElement>(null)
  const promptRef = useRef<HTMLSpanElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  // Mirrors of the line, for measuring. The input's own `scrollWidth` cannot do this job: for text that fits it
  // reports the box rather than the text, and the box is one this code has already widened — so the arithmetic
  // fed on its own output and any shift held itself in place. Backspacing to an empty line left the prompt
  // still clipped.
  const mirrorRef = useRef<HTMLSpanElement>(null)
  const mirrorGhostRef = useRef<HTMLSpanElement>(null)
  const logRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const matrixRef = useRef<HTMLDivElement>(null)
  const matrixArmed = useRef(false)
  const refocusAfterMatrix = useRef(false)
  const [active, setActive] = useState(false)
  // The rain closes on a key (desktop) or a second tap (works on mobile, which has no keys). The
  // first tap only "selects" it, so the tap that might have been meant for something else can't
  // dismiss it by accident.
  const [matrixSelected, setMatrixSelected] = useState(false)
  const { isFunMode } = useFunMode()
  // Fun-mode-only: the just-accepted completion suffix, lit letter-by-letter over an input whose
  // own text is hidden for the moment. Null when no cascade is playing.
  const [cascade, setCascade] = useState<{ prefix: string; suffix: string } | null>(null)
  const cascadeTimeout = useRef<ReturnType<typeof setTimeout>>()

  const close = useCallback(() => {
    setActive(false)
    inputRef.current?.blur()
  }, [])

  const {
    lines,
    input,
    setInput,
    ghost,
    animation,
    mode,
    run,
    acceptCompletion,
    recallHistory,
    cancelAnimation,
    exitFullscreen,
    exitMatrix,
  } = useTerminal({ onExit: close })

  useMatrixRain(canvasRef, mode === TerminalMode.matrix)

  // Fullscreen grows the terminal past the fold — scroll it to the viewport center so the whole
  // thing is visible without the user chasing it down the page.
  useEffect(() => {
    if (mode === TerminalMode.inline) return
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    sectionRef.current?.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
  }, [mode])

  // The page is prerendered, so a visitor can focus the input and type or paste before React
  // hydrates. Hydration keeps that DOM text but neither the state nor the focus event saw it: adopt
  // both, or Enter runs an empty line into a hidden log.
  useEffect(() => {
    const field = inputRef.current
    if (!field) return
    if (field.value) setInput(field.value)
    if (document.activeElement === field) setActive(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only: reads pre-hydration DOM
  }, [])

  // Closing the terminal stops any train and drops out of fullscreen (Escape or the exit command).
  useEffect(() => {
    if (!active) {
      cancelAnimation()
      exitFullscreen()
    }
  }, [active, cancelAnimation, exitFullscreen])

  // Focus the rain so its keydown handler can catch a key-press exit; start it unselected so the
  // first tap only selects. Arm the key path only after the launching key is released: a held Enter
  // fires repeat keydowns, and without this the command's own Enter would exit on entry.
  useEffect(() => {
    if (mode !== TerminalMode.matrix) return
    matrixArmed.current = false
    setMatrixSelected(false)
    matrixRef.current?.focus()
    const arm = () => {
      matrixArmed.current = true
    }
    window.addEventListener('keyup', arm, { once: true })
    return () => window.removeEventListener('keyup', arm)
  }, [mode])

  // A tap/click anywhere outside the rain resets the two-step counter (and clears the ring), so
  // re-selecting it always takes two taps again — one stray tap can never leave it one-tap-from-close.
  useEffect(() => {
    if (mode !== TerminalMode.matrix) return
    const onOutside = (event: PointerEvent) => {
      if (matrixRef.current && !matrixRef.current.contains(event.target as Node)) {
        setMatrixSelected(false)
        matrixRef.current.blur()
      }
    }
    document.addEventListener('pointerdown', onOutside)
    return () => document.removeEventListener('pointerdown', onOutside)
  }, [mode])

  const dismissMatrix = () => {
    // The input isn't mounted yet (still matrix this render) — refocus once it comes back.
    refocusAfterMatrix.current = true
    exitMatrix()
  }

  const onMatrixKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!matrixArmed.current) return
    // '/' and '~' are the terminal's focus keys — in the rain they only (re)highlight it, so the
    // press that brings focus here never doubles as the press that dismisses it.
    if (event.key === '/' || event.key === '~') return
    event.preventDefault()
    dismissMatrix()
  }

  // Tap/click to close — the mobile path, since there's no key to press there. The first tap only
  // selects (arming the exit); the next tap closes. Mirrors the '/'-then-key flow for keyboards.
  const onMatrixClick = () => {
    if (matrixSelected) {
      dismissMatrix()
    } else {
      setMatrixSelected(true)
      matrixRef.current?.focus()
    }
  }

  // Return focus to the command input after the rain closes, so typing continues uninterrupted.
  useEffect(() => {
    if (mode !== TerminalMode.matrix && refocusAfterMatrix.current) {
      refocusAfterMatrix.current = false
      inputRef.current?.focus({ preventScroll: true })
    }
  }, [mode])

  // '/' or '~' focuses the terminal from anywhere on the page, terminal-style. During the rain the
  // input isn't mounted, so it highlights the rain instead — a following key then dismisses it.
  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' && event.key !== '~') return
      if (isTypingTarget(event.target) || event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      if (mode === TerminalMode.matrix) {
        matrixRef.current?.focus()
      } else {
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [mode])

  // Pin to the newest line — on each new command, when the log remounts on reopen, and when a
  // train appears (animation flips null → sprite, not per frame — CSS drives the motion).
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [lines, active, animation])

  // Set before a state-driven value change (accept, recall, clear) whose scroll must wait for the render.
  const scrollAfterAccept = useRef(false)
  // Set while typing when the caret sits at the line's end, so the effect scrolls to it once the text renders.
  const caretAtEnd = useRef(false)

  /**
   * Bring the end of the line into view, and take the completion overlay with it. The input reserves a few
   * characters of room on its right, so this leaves the caret short of the edge with the suffix visible in the
   * gap rather than flush against it with nowhere to draw.
   *
   * Every path that changes the value routes through the effect below so this runs against the rendered text.
   * A path that skips it writes the new text into the reserved gap where it stays hidden — the command grows
   * and the row looks untouched.
   */
  const keepEndInView = useCallback((moveCaret = true) => {
    const field = inputRef.current
    const row = rowRef.current
    const prompt = promptRef.current
    const wrap = wrapRef.current
    const mirror = mirrorRef.current
    if (!field || !row || !prompt || !wrap || !mirror) return

    // Prompt, command and completion are one strip. Work out how far it has to travel to bring its end into
    // view, and spend that on the prompt first: it is the part you already know, and the text only starts
    // moving once the prompt has run out.
    const rowStyle = getComputedStyle(row)
    const room = row.clientWidth - px(rowStyle.paddingLeft) - px(rowStyle.paddingRight)
    const promptRoom = prompt.offsetWidth + px(rowStyle.columnGap)
    const suffix = mirrorGhostRef.current?.offsetWidth ?? 0
    const strip = mirror.offsetWidth + CARET_ROOM

    const travel = Math.max(0, promptRoom + strip - room)
    const slide = Math.min(travel, promptRoom)

    // The negative margin hands the width the prompt gave up over to the input, so the two halves of the strip
    // stay joined instead of leaving a hole where the prompt was.
    prompt.style.transform = `translateX(${-slide}px)`
    wrap.style.marginLeft = `${-slide}px`

    // An input cannot scroll past its own text, and the completion is drawn past the end of it, so the input
    // carries exactly the completion's width as scroll room. Sized to the suffix and zero without one, or it
    // costs the start of the command for nothing.
    const reserve = `${suffix + CARET_ROOM}px`
    field.style.paddingRight = reserve
    if (ghostRef.current) ghostRef.current.style.paddingRight = reserve

    if (!moveCaret) return
    field.scrollLeft = travel - slide
    if (ghostRef.current) ghostRef.current.scrollLeft = field.scrollLeft
  }, [])

  const cancelCascade = useCallback(() => {
    clearTimeout(cascadeTimeout.current)
    setCascade(null)
  }, [])

  // Play the fun-mode reveal over the accepted suffix. The completion is already applied, so this is
  // purely cosmetic: it tears down on any keystroke (see onChange / onInputKeyDown) and on unmount.
  const startCascade = (prefix: string, suffix: string) => {
    if (!isFunMode || !suffix) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return
    clearTimeout(cascadeTimeout.current)
    setCascade({ prefix, suffix })
    const { clearAfter } = cascadeTiming(suffix.length)
    cascadeTimeout.current = setTimeout(() => setCascade(null), clearAfter)
  }

  useEffect(() => () => clearTimeout(cascadeTimeout.current), [])

  // Every change that did not come from a keystroke: accepting a completion, recalling from history, and the
  // clear that follows running a command. All of them arrive through state, so the scroll cannot happen at the
  // call site — the input still holds the old text there. The prompt is brought back in step regardless, since
  // it tracks the length of the line however the line got that way.
  useEffect(() => {
    const moveCaret = scrollAfterAccept.current || caretAtEnd.current
    scrollAfterAccept.current = false
    caretAtEnd.current = false
    keepEndInView(moveCaret)
  }, [input, keepEndInView])

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'Tab') cancelCascade() // any other key finalizes the reveal
    switch (event.key) {
      case 'Enter':
        // A command can move focus to a button at once, and the browser would press it with this same key.
        event.preventDefault()
        run()
        break
      case 'Tab': {
        event.preventDefault()
        const prefix = input
        const suffix = ghost
        scrollAfterAccept.current = true
        acceptCompletion()
        startCascade(prefix, suffix)
        break
      }
      case 'ArrowUp':
        event.preventDefault()
        scrollAfterAccept.current = true
        recallHistory(-1)
        break
      case 'ArrowDown':
        event.preventDefault()
        scrollAfterAccept.current = true
        recallHistory(1)
        break
      case 'Escape':
        // Consume the key so the browser doesn't also act on it (e.g. exiting fullscreen).
        event.preventDefault()
        event.stopPropagation()
        // Step down one level: fullscreen → inline, then inline → closed.
        if (mode !== TerminalMode.inline) exitFullscreen()
        else close()
        break
    }
  }

  // Expanded shows the (tall) log even before any command, so `fullscreen` visibly grows at once.
  const showLog =
    mode !== TerminalMode.matrix && (mode === TerminalMode.expanded || (active && lines.length > 0))

  return (
    <section
      ref={sectionRef}
      className={styles.terminal}
      aria-label="Site terminal"
      data-mode={mode}
    >
      <div
        className={styles.frame}
        data-active={active || undefined}
        // Mouse convenience only — the input itself is the keyboard-accessible control.
        role="presentation"
        onClick={() => {
          if (mode === TerminalMode.matrix) return // the rain handles its own tap/key close
          // Focus unless the click was selecting log text to copy.
          if (window.getSelection()?.toString() === '') inputRef.current?.focus()
        }}
      >
        {mode === TerminalMode.matrix && (
          <div
            ref={matrixRef}
            className={styles.matrixWrap}
            role="button"
            aria-label="Matrix rain, tap or press a key to close"
            tabIndex={0}
            onKeyDown={onMatrixKeyDown}
            onClick={onMatrixClick}
          >
            <canvas ref={canvasRef} className={styles.matrix} aria-hidden="true" />
            <span className={styles.matrixHint} aria-hidden="true">
              {matrixSelected ? 'tap again to close' : 'tap or press a key'}
            </span>
          </div>
        )}
        {mode !== TerminalMode.matrix && showLog && (
          <div ref={logRef} className={styles.log} role="log" aria-live="polite">
            {lines.map((line, index) =>
              line.kind === TerminalLineKind.art ? (
                <pre key={index} className={styles.art}>
                  {line.text}
                </pre>
              ) : (
                <p key={index} className={styles.line}>
                  {line.kind === TerminalLineKind.command && (
                    <span className={styles.prompt} aria-hidden="true">
                      {TERMINAL_PROMPT}{' '}
                    </span>
                  )}
                  {/* Plain text once Fun mode is on, when `fun` would switch it back off. */}
                  {line.kind === TerminalLineKind.funOffer && !isFunMode ? (
                    <SwitchToFun onClick={() => run(line.runs)} />
                  ) : (
                    line.text
                  )}
                </p>
              )
            )}
            {animation !== null && (
              <div className={styles.track}>
                <pre
                  className={styles.train}
                  style={{ animationDuration: `${TRAIN_DURATION_MS}ms` }}
                >
                  {animation}
                </pre>
              </div>
            )}
          </div>
        )}
        {mode !== TerminalMode.matrix && (
          <div className={styles.promptRow} ref={rowRef}>
            <span ref={promptRef} className={styles.prompt} aria-hidden="true">
              {TERMINAL_PROMPT}
            </span>
            <div className={styles.inputWrap} ref={wrapRef}>
              <span ref={mirrorRef} className={styles.mirror} aria-hidden="true">
                {input}
                <span ref={mirrorGhostRef}>{ghost}</span>
              </span>
              {ghost && !cascade && (
                <span ref={ghostRef} className={styles.ghost} aria-hidden="true">
                  <span className={styles.ghostTyped}>{input}</span>
                  {/* Touch stand-in for Tab: on mobile the greyed suffix is tappable to accept the
                      completion (pointer-events gated to mobile in CSS). Decorative for a11y — typing
                      the full command works for everyone; desktop keeps Tab. */}
                  {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
                  <span
                    className={styles.ghostSuffix}
                    data-ghost-suffix
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => {
                      const prefix = input
                      const suffix = ghost
                      scrollAfterAccept.current = true
                      acceptCompletion()
                      startCascade(prefix, suffix)
                      inputRef.current?.focus()
                    }}
                  >
                    {ghost}
                  </span>
                </span>
              )}
              {cascade &&
                (() => {
                  const { step } = cascadeTiming(cascade.suffix.length)
                  return (
                    <span className={styles.cascade} aria-hidden="true" data-cascade>
                      <span className={styles.cascadePrefix}>{cascade.prefix}</span>
                      {[...cascade.suffix].map((char, index) => (
                        <span
                          key={index}
                          className={styles.cascadeChar}
                          data-cascade-char
                          style={{ animationDelay: `${index * step}ms` }}
                        >
                          {char}
                        </span>
                      ))}
                    </span>
                  )
                })()}
              <input
                ref={inputRef}
                className={`${styles.input}${cascade ? ` ${styles.inputCascading}` : ''}`}
                value={input}
                onChange={(event) => {
                  cancelCascade()
                  const field = event.currentTarget
                  // Scroll to the end only when the caret is at the end — a mid-line edit shouldn't yank the
                  // view away. The scroll waits for the effect above, which re-measures the mirror after React
                  // renders the new text; the prompt slide and padding update now regardless.
                  caretAtEnd.current = field.selectionStart === field.value.length
                  setInput(field.value)
                  keepEndInView(false)
                }}
                onKeyDown={onInputKeyDown}
                onFocus={() => setActive(true)}
                placeholder="try 'help'"
                // Typed text and the placeholder aren't text nodes, so the glyph field can't find them on its own.
                data-glyph-shield=""
                aria-label="Type a command"
                spellCheck={false}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
              />
            </div>
          </div>
        )}
      </div>
      <p className={styles.hint} aria-hidden="true">
        press / to jump here · Tab completes · Esc closes
      </p>
      <p className={styles.hintMobile} aria-hidden="true">
        tap the grey text to complete
      </p>
    </section>
  )
}
