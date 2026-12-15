import { useEffect, useRef } from 'react'
import { useLang } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/motion'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const ROWS = 30
const STEP = 14 // px between two points of a line

/**
 * A notebook page as a landscape: ruled lines roll over hills and the red
 * margin runs down them. The pointer pushes a soft gust across the paper.
 */
export function PaperHills({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduce = useReducedMotion()
  const { theme } = useTheme()
  const { lang } = useLang()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const css = getComputedStyle(canvas)
    const color = (name: string) => css.getPropertyValue(name).trim()
    const paper = color('--canvas')
    const shade = color('--soft')
    const rule = color('--rule')
    const margin = color('--margin')
    const marginSide = lang === 'ar' ? 1 : -1

    let width = 0
    let height = 0
    let fill: CanvasGradient | string = paper
    let gust = 0.5
    let target = 0.5
    let energy = 0
    let frame = 0
    let visible = true

    function draw(time: number) {
      if (!ctx || width === 0) return
      ctx.clearRect(0, 0, width, height)
      let marginPoint: [number, number] | null = null

      for (let row = 0; row < ROWS; row += 1) {
        const depth = row / (ROWS - 1) // 0 at the horizon, 1 at the reader
        const spread = 1.7 - 0.7 * depth
        const base = height * (0.4 + 0.62 * Math.pow(depth, 1.3))
        const size = height * (0.27 - 0.16 * depth)
        const lift = (x: number) => {
          const u = (x / width - 0.5) * spread
          const wave =
            0.5 * Math.sin(u * 5.1 + depth * 2.2 + 0.9 + time * 0.16) +
            0.28 * Math.sin(u * 9.3 - depth * 3.4 + 2.2 - time * 0.23) +
            1.5 * u * u
          const near = (x / width - gust) / 0.13
          const push = Math.exp(-near * near) * (0.3 + 0.34 * energy) * Math.sin(depth * 7 - time * 1.5)
          return base - size * (wave + push)
        }

        ctx.beginPath()
        ctx.moveTo(0, lift(0))
        for (let x = STEP; x < width + STEP; x += STEP) ctx.lineTo(x, lift(x))
        ctx.lineTo(width + STEP, height + 2)
        ctx.lineTo(0, height + 2)
        ctx.closePath()
        ctx.fillStyle = fill
        ctx.fill()

        ctx.beginPath()
        ctx.moveTo(0, lift(0))
        for (let x = STEP; x < width + STEP; x += STEP) ctx.lineTo(x, lift(x))
        ctx.strokeStyle = rule
        ctx.globalAlpha = Math.min(1, (1 - depth) * 5)
        ctx.lineWidth = 0.8 + depth * 0.7
        ctx.stroke()
        ctx.globalAlpha = 1

        const marginX = (marginSide * 0.5 / spread + 0.5) * width
        const next: [number, number] = [marginX, lift(marginX)]
        // A row higher than the one behind it hides that stretch of the margin.
        if (marginPoint && next[1] > marginPoint[1]) {
          ctx.beginPath()
          ctx.moveTo(...marginPoint)
          ctx.lineTo(...next)
          ctx.strokeStyle = margin
          ctx.lineWidth = 1.2 + depth * 1.6
          ctx.lineCap = 'round'
          ctx.stroke()
        }
        marginPoint = next
      }
    }

    function loop(now: number) {
      frame = 0
      gust += (target - gust) * 0.045
      energy *= 0.975
      draw(now / 1000)
      if (visible) frame = requestAnimationFrame(loop)
    }
    const start = () => {
      if (!reduce && visible && frame === 0) frame = requestAnimationFrame(loop)
    }

    const resize = new ResizeObserver(() => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      const gradient = ctx.createLinearGradient(0, 0, 0, height)
      gradient.addColorStop(0, shade)
      gradient.addColorStop(0.75, paper)
      fill = gradient
      draw(reduce ? 0 : performance.now() / 1000)
    })
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false
      start()
    })
    const onMove = (event: PointerEvent) => {
      const next = event.clientX / window.innerWidth
      energy = Math.min(1, energy + Math.abs(next - target) * 2)
      target = next
    }

    resize.observe(canvas)
    onScreen.observe(canvas)
    if (!reduce) window.addEventListener('pointermove', onMove, { passive: true })
    start()
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      onScreen.disconnect()
      window.removeEventListener('pointermove', onMove)
    }
  }, [reduce, theme, lang])

  return <canvas ref={ref} aria-hidden="true" className={cn('pointer-events-none block w-full', className)} />
}
