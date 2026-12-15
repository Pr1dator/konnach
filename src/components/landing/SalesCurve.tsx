import { useState } from 'react'
import { fill, useLang } from '@/lib/i18n'

/** Weekly sales of the demo business, in millimes. */
const WEEKS = [3_120, 3_480, 3_310, 4_050, 4_420, 4_180, 5_060, 5_390, 5_240, 6_180, 6_720, 7_350].map((value) => value * 1000)
const W = 600
const H = 220
const MAX = 8_000_000
const xAt = (index: number) => 24 + (index / (WEEKS.length - 1)) * (W - 48)
const yAt = (value: number) => H - (value / MAX) * (H - 20)

/** Smooth path through every week. */
const LINE = WEEKS.map((value, index) => {
  const x = xAt(index)
  const y = yAt(value)
  if (index === 0) return `M${x} ${y}`
  const previousX = xAt(index - 1)
  const middle = (previousX + x) / 2
  return `C${middle} ${yAt(WEEKS[index - 1] ?? 0)} ${middle} ${y} ${x} ${y}`
}).join(' ')

export function SalesCurve() {
  const { dict, format } = useLang()
  const text = dict.landing.sales
  const [week, setWeek] = useState(8)
  const value = WEEKS[week] ?? 0
  const x = xAt(week)
  const y = yAt(value)
  const label = fill(text.week, { n: week + 1 })

  return (
    <div>
      <p aria-live="polite" className="flex flex-wrap items-baseline gap-x-3">
        <span className="num font-display text-3xl font-semibold sm:text-4xl">{format.dinars(value)}</span>
        <span className="text-sm text-muted">{label}</span>
      </p>
      {/* Time runs left to right in both languages, like the figures themselves. */}
      <div
        dir="ltr"
        className="relative mt-4 touch-pan-y rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-brand"
        onPointerMove={(event) => {
          const box = event.currentTarget.getBoundingClientRect()
          const share = ((event.clientX - box.left) / box.width) * W
          setWeek(Math.min(WEEKS.length - 1, Math.max(0, Math.round(((share - 24) / (W - 48)) * (WEEKS.length - 1)))))
        }}
      >
        <svg viewBox={`0 0 ${W} ${H + 8}`} aria-hidden="true" className="block w-full">
          {[0.25, 0.5, 0.75, 1].map((share) => (
            <line key={share} x1="0" x2={W} y1={H - share * (H - 20)} y2={H - share * (H - 20)} stroke="var(--line)" />
          ))}
          <path d={`${LINE} L${xAt(WEEKS.length - 1)} ${H} L${xAt(0)} ${H} Z`} fill="var(--series-1)" opacity="0.1" />
          <path d={LINE} fill="none" stroke="var(--series-1)" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="0" x2={W} y1={H} y2={H} stroke="var(--rule)" />
          <g className="transition-transform duration-200 ease-out" style={{ transform: `translate(${x}px, ${y}px)` }}>
            <line y1="10" y2={H - y} stroke="var(--margin)" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle r="8" fill="var(--margin)" stroke="var(--surface)" strokeWidth="3" />
          </g>
        </svg>
        <input
          type="range"
          min={0}
          max={WEEKS.length - 1}
          value={week}
          onChange={(event) => setWeek(Number(event.target.value))}
          aria-label={text.slider}
          aria-valuetext={`${label}, ${format.dinars(value)}`}
          className="absolute inset-0 size-full cursor-ew-resize opacity-0"
        />
      </div>
    </div>
  )
}
