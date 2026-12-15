import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const VARIANTS = {
  solid: 'bg-brand text-brand-ink hover:bg-brand-deep',
  line: 'border border-rule bg-surface text-ink hover:bg-soft',
  ghost: 'text-ink hover:bg-soft',
  danger: 'border border-margin/50 text-margin hover:bg-margin/8',
  paper: 'bg-white text-[#1b2785] hover:bg-[#e9edfb]',
}

export function buttonClass(variant: keyof typeof VARIANTS = 'solid', className?: string) {
  return cn(
    'inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-[0.9rem] font-medium transition-colors active:translate-y-px disabled:pointer-events-none disabled:opacity-50 md:h-10',
    VARIANTS[variant],
    className,
  )
}

export function Button({
  variant,
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />
}
