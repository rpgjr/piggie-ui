export type SplitKey = 'ME_EQUAL' | 'ME_FULL' | 'ME_CUSTOM' | 'THEM_EQUAL' | 'THEM_FULL' | 'THEM_CUSTOM'

export const isCustom = (key: SplitKey) => key === 'ME_CUSTOM' || key === 'THEM_CUSTOM'

/**
 * Who lent it and how much of the typed total is owed, for each way an expense can be split between two people.
 * A custom split owes the amount typed for it, which can be any part of the total.
 */
export function splitResult(key: SplitKey, total: number, custom = 0) {
  const iPaid = key.startsWith('ME_')
  const owed = isCustom(key) ? custom : key.endsWith('_EQUAL') ? Math.round(total * 50) / 100 : total
  return { iPaid, owed }
}
