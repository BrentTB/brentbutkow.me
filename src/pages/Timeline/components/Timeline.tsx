import { useRef, useState } from 'react'
import { useMediaQuery } from '../../../components/utils/useMediaQuery'
import { useFunMode } from '../../../contexts/useFunMode'
import { cssVars } from '../../../utils/css-vars'
import { timelineCopy } from '../data'
import { braceReach, bracePath } from '../engine/brace-path'
import { ANCHOR, CURL, TIP_HALF, TOP_PAD, layoutTimeline } from '../engine/layout'
import { type MomentEntry, type MonthRange, type SpanEntry } from '../timeline.types'
import { useLabelHeights } from '../useLabelHeights'
import { Brace, BraceTip } from './Brace'
import { EntryLabel } from './EntryLabel'
import styles from './Timeline.module.scss'

/** Below this, both sides of the axis no longer fit. Matches the breakpoint in Timeline.module.scss. */
const SINGLE_COLUMN_QUERY = '(max-width: 860px)'

// Pixel sizes of the drawn parts between the text columns.
const WIDE = { pixelsPerMonth: 20, axis: 64, fan: 76, lane: 22, lanes: 118, labelGap: 20 }
const NARROW = { pixelsPerMonth: 32, axis: 44, fan: 0, lane: 11, lanes: 62, labelGap: 14 }
/** Breathing room between the end of a line and the label it points at. */
const LINE_GAP = 10
/** One column's lines finish bending by here, short of the dashes beside the achievements. */
const NARROW_BEND_BY = 46
/** How far a project's label is set in from its job's. Matches .project in EntryLabel.module.scss. */
const PROJECT_INDENT = 16

type TimelineProps = {
  spans: SpanEntry[]
  moments: MomentEntry[]
  view: MonthRange
  now: number
}

/** A sideways S from one point to another, level at both ends. */
const curve = (x1: number, y1: number, x2: number, y2: number): string => {
  const middle = (x1 + x2) / 2
  return `M${x1} ${y1} C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`
}

// Coming back from an entry's page lands on that entry instead of the top. React Router's own history
// state is kept, so its back and forward still work.
const rememberPlace = (id: string) =>
  window.history.replaceState(window.history.state, '', `#${id}`)

export function Timeline({ spans, moments, view, now }: TimelineProps) {
  const { isFunMode } = useFunMode()
  const singleColumn = useMediaQuery(SINGLE_COLUMN_QUERY)
  const [activeId, setActiveId] = useState<string | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const size = singleColumn ? NARROW : WIDE

  const labelsKey = [...spans, ...moments].map(({ id }) => id).join()
  const heights = useLabelHeights(
    container,
    `${labelsKey}|${view.start}-${view.end}|${singleColumn}|${isFunMode}`
  )
  const layout = layoutTimeline({
    spans,
    moments,
    view,
    now,
    pixelsPerMonth: size.pixelsPerMonth,
    labelGap: size.labelGap,
    heights,
    singleColumn,
  })

  const activeSpan = layout.spans.find(({ entry }) => entry.id === activeId)
  const still = layout.spans.filter(({ travel }) => !travel)
  const lineEnd = size.lanes - LINE_GAP
  const projectLanes = layout.spans.filter(({ entry }) => entry.partOf).map(({ lane }) => lane)
  const projectsEdge = Math.max(0, ...projectLanes) * size.lane + CURL

  const highlight = (id: string) => ({
    onMouseEnter: () => setActiveId(id),
    onMouseLeave: () => setActiveId(null),
    onFocus: () => setActiveId(id),
    onBlur: () => setActiveId(null),
  })
  const stateOf = (id: string) => (id === activeId ? styles.active : '')
  const spanClass = ({ id, kind, partOf }: SpanEntry) =>
    `${styles[kind]} ${partOf ? styles.project : ''} ${stateOf(id)}`

  const entries = [...layout.spans, ...layout.moments].sort((a, b) => a.labelTop - b.labelTop)

  return (
    <div
      ref={container}
      className={styles.timeline}
      data-single-column={singleColumn || undefined}
      style={cssVars({
        height: layout.height,
        '--axis': `${size.axis}px`,
        '--fan': `${size.fan}px`,
        '--lanes': `${size.lanes}px`,
      })}
    >
      {activeSpan && (
        <div
          className={`${styles.band} ${styles[activeSpan.entry.kind]}`}
          style={{ top: activeSpan.top, height: activeSpan.bottom - activeSpan.top }}
          aria-hidden="true"
        />
      )}

      <div className={styles.axis} aria-hidden="true">
        <div
          className={styles.ruler}
          style={{ top: TOP_PAD, height: layout.axisBottom - TOP_PAD }}
        />
        {layout.years.map(({ year, top, bottom, pixelsPerMonth }) => (
          <div
            key={year}
            className={styles.year}
            style={cssVars({ top, height: bottom - top, '--month': `${pixelsPerMonth}px` })}
          >
            <span className={styles.yearNumber}>{year}</span>
          </div>
        ))}
        {view.end === now && (
          <span className={styles.today} style={{ top: TOP_PAD }}>
            {isFunMode ? timelineCopy.todayFun : timelineCopy.today}
          </span>
        )}
      </div>

      {!singleColumn && (
        <svg className={styles.fan} width={size.fan} height={layout.height} aria-hidden="true">
          {layout.moments.map(({ entry, labelTop, yearY }) => (
            <path
              key={entry.id}
              className={stateOf(entry.id)}
              d={curve(LINE_GAP, labelTop + ANCHOR, size.fan, yearY)}
            />
          ))}
        </svg>
      )}

      <svg className={styles.leaders} width={size.lanes} height={layout.height} aria-hidden="true">
        {still.map((span) => (
          <path
            key={span.entry.id}
            className={spanClass(span.entry)}
            d={bracePath(span, span.lane * size.lane)}
          />
        ))}
        {still.map(({ entry, lane, heads, tipY, labelTop }) => {
          const start = lane * size.lane + braceReach(heads)
          // A job's line stays level until it is past its projects' braces.
          const bend = heads ? Math.max(start, projectsEdge) : start
          const end = lineEnd + (entry.partOf ? PROJECT_INDENT : 0)
          const bent = singleColumn ? NARROW_BEND_BY : end
          const d = `M${start} ${tipY} H${bend} ${curve(bend, tipY, bent, labelTop + ANCHOR)} H${end}`
          return (
            <g key={entry.id} className={spanClass(entry)}>
              <path className={styles.halo} d={d} />
              <path d={d} />
            </g>
          )
        })}
      </svg>

      <ol className={styles.entries}>
        {entries.map((item) => {
          if (!('lane' in item)) {
            const { entry, labelTop } = item
            return (
              <li
                key={entry.id}
                id={entry.id}
                className={`${styles.entry} ${styles.moment}`}
                style={{ top: labelTop }}
                {...highlight(entry.id)}
              >
                <EntryLabel entry={entry} onOpen={() => rememberPlace(entry.id)} />
              </li>
            )
          }

          const { entry, lane, braceTop, braceBottom, openTop, openBottom, labelTop } = item
          const { roomy, travel } = item
          const label = (
            <EntryLabel entry={entry} roomy={roomy} onOpen={() => rememberPlace(entry.id)} />
          )
          if (!travel) {
            return (
              <li
                key={entry.id}
                id={entry.id}
                className={`${styles.entry} ${styles.span}`}
                style={{ top: labelTop }}
                {...highlight(entry.id)}
              >
                {label}
              </li>
            )
          }

          // A long brace mostly has nothing beside it, so its tip and label keep pace with the scroll.
          const laneX = lane * size.lane
          const spineTop = braceTop + (openTop ? 0 : CURL)
          const spineBottom = braceBottom - (openBottom ? 0 : CURL)
          return (
            <li
              key={entry.id}
              id={entry.id}
              className={styles.travelling}
              style={{ top: braceTop, height: braceBottom - braceTop }}
            >
              <Brace
                className={`${styles.brace} ${spanClass(entry)}`}
                style={cssVars({ top: 0, height: '100%', '--lane-x': `${laneX}px` })}
                openTop={openTop}
                openBottom={openBottom}
              >
                <div
                  className={styles.track}
                  style={{
                    paddingTop: travel.top - spineTop,
                    paddingBottom: spineBottom - travel.bottom,
                  }}
                >
                  <div className={styles.traveller} {...highlight(entry.id)}>
                    <BraceTip y={ANCHOR} reach={lineEnd - laneX - CURL - TIP_HALF} />
                    <div style={{ marginLeft: size.lanes - laneX }}>{label}</div>
                  </div>
                </div>
              </Brace>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
