import { useEffect, useRef } from 'react'
import { useLang } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/motion'

const SIZES = [116, 84]
const ROD = 138
/** Resting places, from the centre of the scene. */
const HOMES = [
  { x: -52, y: -22 },
  { x: 58, y: 52 },
]
type Body = { x: number; y: number; vx: number; vy: number }

/** Two coins on a rod: they lean towards the pointer and can be grabbed and flung. */
export function CoinToy() {
  const { lang } = useLang()
  const reduce = useReducedMotion()
  const scene = useRef<HTMLDivElement>(null)
  const coins = useRef<(HTMLDivElement | null)[]>([])
  const rod = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = scene.current
    if (!element) return
    const bodies: Body[] = HOMES.map((home) => ({ ...home, vx: 0, vy: 0 }))
    let pointer: { x: number; y: number } | null = null
    let grabbed: Body | null = null
    let frame = 0

    const paint = () => {
      const [a, b] = bodies as [Body, Body]
      bodies.forEach((body, index) => {
        const coin = coins.current[index]
        if (coin) coin.style.transform = `translate(-50%, -50%) translate(${body.x}px, ${body.y}px) rotate(${body.x * 0.35}deg)`
      })
      if (rod.current) {
        const length = Math.hypot(b.x - a.x, b.y - a.y)
        rod.current.style.width = `${length}px`
        rod.current.style.transform = `translate(${a.x}px, ${a.y}px) rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`
      }
    }

    const tick = () => {
      bodies.forEach((body, index) => {
        const home = HOMES[index] as (typeof HOMES)[number]
        if (body === grabbed && pointer) {
          body.vx = (pointer.x - body.x) * 0.4
          body.vy = (pointer.y - body.y) * 0.4
        } else {
          body.vx += (home.x - body.x) * 0.014
          body.vy += (home.y - body.y) * 0.014
          if (pointer && !grabbed) {
            const dx = pointer.x - body.x
            const dy = pointer.y - body.y
            const pull = Math.max(0, 1 - Math.hypot(dx, dy) / 220) * 0.012
            body.vx += dx * pull
            body.vy += dy * pull
          }
          body.vx *= 0.94
          body.vy *= 0.94
        }
        body.x += body.vx
        body.y += body.vy
      })
      // The rod keeps its length: both ends share the correction, a held coin gives none.
      const [a, b] = bodies as [Body, Body]
      const dx = b.x - a.x
      const dy = b.y - a.y
      const length = Math.hypot(dx, dy) || 1
      const extra = (length - ROD) / length
      const shareA = grabbed === a ? 0 : grabbed === b ? 1 : 0.5
      for (const [body, share] of [[a, shareA], [b, shareA - 1]] as const) {
        body.x += dx * extra * share
        body.y += dy * extra * share
        body.vx += dx * extra * share * 0.5
        body.vy += dy * extra * share * 0.5
      }
      paint()
      const moving = bodies.some((body) => Math.hypot(body.vx, body.vy) > 0.03)
      frame = moving || pointer ? requestAnimationFrame(tick) : 0
    }
    const wake = () => {
      if (frame === 0) frame = requestAnimationFrame(tick)
    }

    const locate = (event: PointerEvent) => {
      const box = element.getBoundingClientRect()
      pointer = { x: event.clientX - box.left - box.width / 2, y: event.clientY - box.top - box.height / 2 }
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && !grabbed) return
      locate(event)
      wake()
    }
    const onDown = (event: PointerEvent) => {
      const index = coins.current.findIndex((coin) => coin?.contains(event.target as Node))
      if (index < 0) return
      locate(event)
      grabbed = bodies[index] ?? null
      element.setPointerCapture(event.pointerId)
      wake()
    }
    const onUp = (event: PointerEvent) => {
      grabbed = null
      if (event.pointerType !== 'mouse') pointer = null
    }
    const onLeave = () => {
      if (!grabbed) pointer = null
    }

    paint()
    if (reduce) return
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerdown', onDown)
    element.addEventListener('pointerup', onUp)
    element.addEventListener('pointercancel', onUp)
    element.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(frame)
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerdown', onDown)
      element.removeEventListener('pointerup', onUp)
      element.removeEventListener('pointercancel', onUp)
      element.removeEventListener('pointerleave', onLeave)
    }
  }, [reduce])

  const unit = lang === 'ar' ? 'د.ت' : 'DT'
  return (
    <div ref={scene} aria-hidden="true" dir="ltr" className="relative h-full min-h-64 select-none">
      <div ref={rod} className="absolute left-1/2 top-1/2 -mt-1.5 h-3 origin-left rounded-full bg-white" />
      {SIZES.map((size, index) => (
        <div
          key={size}
          ref={(element) => {
            coins.current[index] = element
          }}
          className="absolute left-1/2 top-1/2 grid touch-none cursor-grab place-items-center rounded-full bg-white font-display font-semibold text-[#1b2785] active:cursor-grabbing"
          style={{ width: size, height: size, fontSize: size * 0.3 }}
        >
          <span className="grid size-[84%] place-items-center rounded-full border-2 border-dashed border-[#b9caf3]">{index === 0 ? unit : '½'}</span>
        </div>
      ))}
    </div>
  )
}
