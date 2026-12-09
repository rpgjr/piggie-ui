/** An amount typed by hand: empty is zero, anything that is not a number of at most 2 decimals is invalid (null). */
export function parseAmount(text: string): number | null {
  const t = text.trim().replace(/,/g, '')
  if (t === '') return 0
  return /^\d{1,12}(\.\d{1,2})?$/.test(t) ? Number(t) : null
}
