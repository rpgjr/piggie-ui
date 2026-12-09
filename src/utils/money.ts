const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export const formatPeso = (amount: number) => peso.format(amount)

/** A short peso amount for chart axes: ₱500, ₱12k, ₱1.2M. */
export function compactPeso(amount: number) {
  const abs = Math.abs(amount)
  const sign = amount < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}₱${+(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000) return `${sign}₱${+(abs / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`
  return `${sign}₱${Math.round(abs)}`
}
