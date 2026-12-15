import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { Check, Minus } from 'lucide-react'
import { CoinToy } from '@/components/landing/CoinToy'
import { NotesDemo } from '@/components/landing/NotesDemo'
import { SalesCurve } from '@/components/landing/SalesCurve'
import { useLang } from '@/lib/i18n'
import { useReducedMotion } from '@/lib/motion'

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  )
}

/** Everything between the hero and the closing call, loaded after the first paint. */
export default function LandingSections() {
  const { dict } = useLang()
  const text = dict.landing
  return (
    <>
      <section id="principe" className="shell scroll-mt-6 pb-20 pt-16 md:pb-28 md:pt-24">
        <Reveal>
          <div className="mb-10 grid items-end gap-4 md:grid-cols-[1.4fr_1fr] md:gap-12">
            <h2 className="text-[clamp(1.9rem,4.4vw,3.3rem)]">{text.notes.title}</h2>
            <p className="text-muted md:pb-1.5 md:text-lg">{text.notes.body}</p>
          </div>
          <NotesDemo />
        </Reveal>
      </section>

      <section id="chiffres" className="shell grid scroll-mt-6 gap-5 pb-20 md:pb-28 lg:grid-cols-[5fr_7fr]">
        <Reveal className="on-sky grid content-between overflow-hidden rounded-2xl bg-sky text-white">
          <div className="p-6 pb-0 sm:p-8 sm:pb-0">
            <h2 className="text-2xl sm:text-[1.9rem]">{text.debt.title}</h2>
            <p className="mt-3 max-w-sm text-white/80">{text.debt.body}</p>
          </div>
          <div className="relative h-72">
            <CoinToy />
          </div>
        </Reveal>
        <Reveal className="card grid content-between gap-8 rounded-2xl p-6 sm:p-8">
          <div>
            <h2 className="text-2xl sm:text-[1.9rem]">{text.sales.title}</h2>
            <p className="mt-3 max-w-md text-muted">{text.sales.body}</p>
          </div>
          <SalesCurve />
        </Reveal>
      </section>

      <section id="equipe" className="shell scroll-mt-6 pb-20 md:pb-28">
        <Reveal className="grid gap-8 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
          <div>
            <h2 className="text-[clamp(1.9rem,4vw,2.9rem)]">{text.team.title}</h2>
            <p className="mt-4 max-w-md text-muted md:text-lg">{text.team.body}</p>
          </div>
          <table className="w-full self-start text-start">
            <caption className="sr-only">{text.team.can}</caption>
            <thead>
              <tr className="border-b-2 border-margin/70 text-sm">
                <td />
                <th scope="col" className="px-2 pb-3 font-medium">{dict.role.admin}</th>
                <th scope="col" className="px-2 pb-3 font-medium">{dict.role.employee}</th>
              </tr>
            </thead>
            <tbody>
              {text.team.rows.map(([label, employee]) => (
                <tr key={label} className="border-b border-rule">
                  <th scope="row" className="py-3.5 pe-3 text-start font-normal">{label}</th>
                  {[true, employee].map((allowed, index) => (
                    <td key={index} className="w-20 px-2 text-center sm:w-28">
                      {allowed ? <Check aria-hidden="true" className="mx-auto size-5 text-ok" /> : <Minus aria-hidden="true" className="mx-auto size-5 text-muted" />}
                      <span className="sr-only">{allowed ? text.team.yes : text.team.no}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </section>
    </>
  )
}
