import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PaymentBadge, StatusBadge } from '@/components/ui/Badges'
import type { OrderStatus } from '@shared/types'
import { useLang } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

const ORDERS: { code: string; qty: number; price: number; paid: number; status: OrderStatus; shop: { fr: string; ar: string } }[] = [
  { code: 'KN-0412', qty: 12, price: 38_400, paid: 230_400, status: 'delivered', shop: { fr: 'Épicerie El Amen', ar: 'بقالة الأمان' } },
  { code: 'KN-0413', qty: 6, price: 28_900, paid: 0, status: 'preparing', shop: { fr: 'Café du Port', ar: 'مقهى الميناء' } },
  { code: 'KN-0414', qty: 10, price: 4_200, paid: 42_000, status: 'delivered', shop: { fr: 'Hôtel Dar Jasmin', ar: 'نزل دار الياسمين' } },
]
const EASE = [0.2, 0.7, 0.2, 1] as const

/** The same order twice: scribbled in the notebook, then clean in the app. */
export function NotesDemo() {
  const { dict, lang, format } = useLang()
  const reduce = useReducedMotion()
  const text = dict.landing.notes
  const [active, setActive] = useState(0)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (reduce || touched) return
    const id = window.setInterval(() => setActive((value) => (value + 1) % ORDERS.length), 4200)
    return () => window.clearInterval(id)
  }, [reduce, touched])

  const order = ORDERS[active] as (typeof ORDERS)[number]
  const total = order.qty * order.price
  const cells = [
    { key: 'shop', label: dict.orders.client, value: <b className="font-semibold">{order.shop[lang]}</b> },
    { key: 'goods', label: text.product, value: <>{order.qty} × {text.goods[active]}</> },
    { key: 'status', label: dict.orders.status, value: <StatusBadge status={order.status} /> },
    { key: 'total', label: dict.orders.total, value: <span className="num">{format.money(total)}</span> },
    { key: 'payment', label: dict.orders.payment, value: <PaymentBadge order={{ total, paid: order.paid, status: order.status }} /> },
    {
      key: 'left',
      label: dict.orders.left,
      value: <span className={cn('num font-semibold', total > order.paid ? 'text-margin' : 'text-ok')}>{format.money(total - order.paid)}</span>,
    },
  ]

  return (
    <div className="grid overflow-hidden rounded-2xl border border-line lg:grid-cols-[1.15fr_1fr]">
      <div className="ruled relative pb-6 pt-[calc(var(--row)+0.62rem)] ps-14 sm:ps-20">
        <span aria-hidden="true" className="absolute inset-y-0 start-10 w-0.5 bg-margin/70 sm:start-14" />
        {text.lines.map((line, index) => (
          <button
            key={line}
            type="button"
            aria-pressed={index === active}
            onClick={() => {
              setTouched(true)
              setActive(index)
            }}
            className={cn(
              'hand relative flex h-[var(--row)] w-full items-end pb-2 pe-2 text-start text-[0.75rem] leading-snug transition-colors sm:text-[1.15rem]',
              index === active ? 'text-brand' : 'text-muted hover:text-ink',
            )}
          >
            <span className="relative">
              {line}
              {index === active ? (
                <motion.span
                  key={`${lang}-${active}`}
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-1 h-[3px] origin-left rounded-full bg-margin rtl:origin-right"
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.55, ease: EASE }}
                />
              ) : null}
            </span>
          </button>
        ))}
      </div>

      <div className="flex min-h-[19rem] flex-col justify-center border-t border-line bg-canvas p-5 sm:p-8 lg:border-s lg:border-t-0" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={active}
            className="card p-5 shadow-[0_18px_40px_-26px_rgba(20,30,100,0.5)]"
            initial={reduce ? false : 'hidden'}
            animate="shown"
            exit={reduce ? undefined : { opacity: 0, transition: { duration: 0.15 } }}
            variants={{ shown: { transition: { staggerChildren: 0.07, delayChildren: 0.15 } } }}
          >
            <p className="num mb-4 border-b border-rule pb-3 font-display text-lg font-semibold">
              <bdi>{order.code}</bdi>
            </p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
              {cells.map((cell) => (
                <motion.div
                  key={cell.key}
                  variants={{ hidden: { opacity: 0, y: 10 }, shown: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } } }}
                >
                  <dt className="mb-1 text-xs text-muted">{cell.label}</dt>
                  <dd>{cell.value}</dd>
                </motion.div>
              ))}
            </dl>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
