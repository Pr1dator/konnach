/** "1 234,5" or "1234.5" dinars → 1234500 millimes. Anything else gives 0, which the server refuses. */
export function fromDinars(text: string): number {
  const value = Number(text.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(value) ? Math.round(value * 1000) : 0
}

/** Millimes → "1234,500", ready to edit in a form. */
export const toDinars = (millimes: number) => (millimes / 1000).toFixed(3).replace('.', ',')
