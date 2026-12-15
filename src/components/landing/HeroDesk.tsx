import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { BookOpen, Check, ClipboardList, LayoutDashboard, Minus, Move, Plus, RotateCcw, Truck, Undo2, Users, Wallet, type LucideIcon } from 'lucide-react'
import { Logo } from '@/components/Logo'
import { fill, useLang } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

type StepId = 'order' | 'delivery' | 'payment'
type Point = { x: number; y: number }
const STEPS: StepId[] = ['order', 'delivery', 'payment']
const LINKS: [StepId, StepId][] = [
  ['order', 'delivery'],
  ['delivery', 'payment'],
]
/** Share of the free space of the canvas, so the layout holds at every width. */
const HOME: Record<StepId, Point> = { order: { x: 0, y: 0.06 }, delivery: { x: 0.5, y: 0.9 }, payment: { x: 1, y: 0 } }
const NAV_ICONS: LucideIcon[] = [LayoutDashboard, ClipboardList, Users, BookOpen]

const TOTAL = 460_800
const RECEIVED = 200_000
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Draws a smooth curve between the two facing edges of two cards: sideways, or up and down when they share a column. */
function connector(a: HTMLElement, b: HTMLElement): string {
  const ax = a.offsetLeft
  const bx = b.offsetLeft
  if (Math.abs(bx - ax) < a.offsetWidth + 24) {
    const down = b.offsetTop >= a.offsetTop
    const top = a.offsetTop + (down ? a.offsetHeight : 0)
    const end = b.offsetTop + (down ? 0 : b.offsetHeight)
    const middle = (top + end) / 2
    const from = ax + a.offsetWidth / 2
    const to = bx + b.offsetWidth / 2
    return `M${from} ${top} C${from} ${middle} ${to} ${middle} ${to} ${end}`
  }
  const forward = bx >= ax
  const x1 = forward ? ax + a.offsetWidth : ax
  const x2 = forward ? bx : bx + b.offsetWidth
  const y1 = a.offsetTop + a.offsetHeight / 2
  const y2 = b.offsetTop + b.offsetHeight / 2
  const bend = (x2 - x1) / 2
  return `M${x1} ${y1} C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`
}

export function HeroDesk() {
  const { dict, lang, format } = useLang()
  const text = dict.landing.desk
  const reduce = useReducedMotion()
  const mirror = lang === 'ar'

  const [spots, setSpots] = useState(HOME)
  const [held, setHeld] = useState<StepId | null>(null)
  const [touched, setTouched] = useState(false)
  const [zoom, setZoom] = useState(100)
  const [paid, setPaid] = useState(false)
  const [paths, setPaths] = useState<string[]>([])

  const desk = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLDivElement>(null)
  const cards = useRef<Partial<Record<StepId, HTMLElement | null>>>({})
  const grab = useRef<Point>({ x: 0, y: 0 })

  // Connectors are measured from the cards after every move, resize or language change.
  useLayoutEffect(() => {
    const measure = () =>
      setPaths(
        LINKS.map(([from, to]) => {
          const a = cards.current[from]
          const b = cards.current[to]
          return a && b ? connector(a, b) : ''
        }),
      )
    measure()
    const observer = new ResizeObserver(measure)
    if (canvas.current) observer.observe(canvas.current)
    return () => observer.disconnect()
  }, [spots, lang, paid])

  // The desk leans towards the mouse.
  useEffect(() => {
    const element = desk.current
    if (!element || reduce || !window.matchMedia('(pointer: fine)').matches) return
    let frame = 0
    const now = { x: 0, y: 0 }
    const goal = { x: 0, y: 0 }
    const tick = () => {
      now.x += (goal.x - now.x) * 0.08
      now.y += (goal.y - now.y) * 0.08
      element.style.transform = `rotateY(${now.x * 4.5}deg) rotateX(${-now.y * 4}deg) translateY(${now.y * 6}px)`
      frame = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y) > 0.002 ? requestAnimationFrame(tick) : 0
    }
    const onMove = (event: PointerEvent) => {
      goal.x = (event.clientX / window.innerWidth) * 2 - 1
      goal.y = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1)
      if (frame === 0) frame = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      element.style.transform = ''
    }
  }, [reduce])

  function place(id: StepId, spot: Point) {
    setTouched(true)
    setSpots((current) => ({ ...current, [id]: { x: clamp(spot.x, 0, 1), y: clamp(spot.y, 0, 1) } }))
  }

  function onDown(id: StepId, event: ReactPointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    grab.current = { x: event.clientX - box.left, y: event.clientY - box.top }
    event.currentTarget.setPointerCapture(event.pointerId)
    setHeld(id)
  }

  function onDrag(id: StepId, event: ReactPointerEvent<HTMLButtonElement>) {
    if (held !== id || !canvas.current) return
    const area = canvas.current.getBoundingClientRect()
    const card = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - grab.current.x - area.left) / (area.width - card.width)
    place(id, { x: mirror ? 1 - x : x, y: (event.clientY - grab.current.y - area.top) / (area.height - card.height) })
  }

  function onKey(id: StepId, event: KeyboardEvent) {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (!move) return
    event.preventDefault()
    const [dx = 0, dy = 0] = move
    place(id, { x: spots[id].x + dx * 0.06 * (mirror ? -1 : 1), y: spots[id].y + dy * 0.1 })
  }

  const left = paid ? 0 : TOTAL - RECEIVED
  const content: Record<StepId, [LucideIcon, string, string, string]> = {
    order: [ClipboardList, text.order, text.shop, text.goods],
    delivery: [Truck, text.delivery, dict.status.delivered, text.arrived],
    payment: [Wallet, text.payment, paid ? text.paid : dict.payment.partial, format.money(left)],
  }
  const amounts: [string, number][] = [
    [text.total, TOTAL],
    [text.received, TOTAL - left],
    [text.left, left],
  ]

  return (
    <div className="[perspective:1600px]">
      <div
        ref={desk}
        role="group"
        aria-label={text.label}
        className="relative mx-auto grid h-[33rem] max-w-[61rem] overflow-hidden rounded-2xl bg-surface text-ink shadow-[0_40px_90px_-30px_rgba(6,10,50,0.7)] md:h-[34rem] md:grid-cols-[10.5rem_1fr] lg:grid-cols-[10.5rem_1fr_12rem]"
      >
        {/* The notebook margin */}
        <div aria-hidden="true" className="hidden border-e-2 border-margin/70 px-3 py-4 md:block">
          <Logo className="px-2 text-base" />
          <ul className="mt-6 space-y-1 text-[0.8rem]">
            {text.nav.map((label, index) => {
              const Icon = NAV_ICONS[index] as LucideIcon
              return (
                <li key={label} className={cn('flex items-center gap-2 rounded-lg px-2 py-2 text-muted', index === 1 && 'bg-soft font-medium text-ink')}>
                  <Icon className="size-4" />
                  {label}
                </li>
              )
            })}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col">
          <div className="flex h-14 items-center gap-3 border-b border-line px-4">
            <p className="min-w-0 truncate text-sm font-semibold">
              {text.order} <bdi className="num">KN-0412</bdi>
            </p>
            <div className="ms-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaid((value) => !value)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[0.8rem] font-medium transition-colors',
                  paid ? 'text-muted hover:bg-soft' : 'bg-brand text-brand-ink hover:bg-brand-deep',
                )}
              >
                {paid ? <Undo2 aria-hidden="true" className="size-4 rtl:-scale-x-100" /> : <Check aria-hidden="true" className="size-4" />}
                {paid ? text.undo : text.pay}
              </button>
            </div>
          </div>

          <div className="desk-dots relative flex-1 overflow-hidden">
            <div
              ref={canvas}
              className="absolute inset-x-4 bottom-48 top-14 transition-transform duration-300 md:bottom-52"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
                {paths.map((path, index) => (
                  <path key={index} d={path} fill="none" stroke="var(--margin)" strokeWidth="1.6" className="dash-march" />
                ))}
              </svg>
              {STEPS.map((id) => {
                const [Icon, title, main, detail] = content[id]
                const spot = spots[id]
                const x = mirror ? 1 - spot.x : spot.x
                return (
                  <button
                    key={id}
                    type="button"
                    ref={(element) => {
                      cards.current[id] = element
                    }}
                    aria-label={fill(text.step, { name: title })}
                    onPointerDown={(event) => onDown(id, event)}
                    onPointerMove={(event) => onDrag(id, event)}
                    onPointerUp={() => setHeld(null)}
                    onPointerCancel={() => setHeld(null)}
                    onKeyDown={(event) => onKey(id, event)}
                    className={cn(
                      'absolute w-(--w) [--w:7.6rem] sm:[--w:9.9rem] cursor-grab touch-none select-none rounded-xl border border-line bg-surface p-2.5 text-start shadow-[0_6px_18px_-10px_rgba(20,30,100,0.5)] transition-shadow sm:p-3',
                      held === id && 'z-10 cursor-grabbing ring-2 ring-brand shadow-[0_18px_36px_-14px_rgba(20,30,100,0.65)]',
                    )}
                    style={{ left: `calc((100% - var(--w)) * ${x})`, top: `calc((100% - 5.4rem) * ${spot.y})` }}
                    data-step={id}
                  >
                    <span className="flex items-center gap-1.5 text-[0.72rem] text-muted">
                      <Icon aria-hidden="true" className="size-3.5 shrink-0 text-brand" />
                      {title}
                    </span>
                    <span className="mt-1.5 block truncate text-[0.82rem] font-semibold">{main}</span>
                    <span className="num block truncate text-[0.74rem] text-muted">{detail}</span>
                    {id === 'payment' && paid ? (
                      <span aria-hidden="true" className="stamp absolute -bottom-3 end-2 rounded-md border-2 border-margin bg-surface/90 px-2 py-0.5 font-display text-sm font-semibold text-margin">
                        {text.paid}
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            <div className="absolute start-3 top-3 flex items-center rounded-lg border border-line bg-surface text-muted">
              <button type="button" aria-label={text.zoomOut} disabled={zoom <= 70} onClick={() => setZoom((value) => value - 10)} className="grid size-8 place-items-center hover:text-ink disabled:opacity-40">
                <Minus aria-hidden="true" className="size-3.5" />
              </button>
              <span className="num w-10 text-center text-xs">{zoom}%</span>
              <button type="button" aria-label={text.zoomIn} disabled={zoom >= 110} onClick={() => setZoom((value) => value + 10)} className="grid size-8 place-items-center hover:text-ink disabled:opacity-40">
                <Plus aria-hidden="true" className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label={text.reset}
                onClick={() => {
                  setSpots(HOME)
                  setZoom(100)
                }}
                className="grid size-8 place-items-center border-s border-line hover:text-ink"
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
              </button>
            </div>
            <p className={cn('pointer-events-none absolute end-3 top-4 flex items-center gap-1.5 rounded-md bg-canvas px-1.5 text-xs text-muted transition-opacity duration-500', touched && 'opacity-0')}>
              <Move aria-hidden="true" className="size-3.5" />
              {text.hint}
            </p>
          </div>
        </div>

        <dl className="hidden border-s border-line p-4 text-sm lg:block">
          {amounts.map(([label, amount], index) => (
            <div key={label} className="border-b border-rule py-3 first:pt-0">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className={cn('num mt-0.5 font-semibold', index === 2 && (left > 0 ? 'text-margin' : 'text-ok'))}>{format.money(amount)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
