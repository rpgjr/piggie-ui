export type SplitKey = 'ME_EQUAL' | 'ME_FULL' | 'THEM_EQUAL' | 'THEM_FULL'

/** Who lent it and how much of the typed amount is owed, for each way an expense can be split between two people. */
export function splitResult(key: SplitKey, total: number) {
  const iPaid = key === 'ME_EQUAL' || key === 'ME_FULL'
  const owed = key === 'ME_EQUAL' || key === 'THEM_EQUAL' ? Math.round(total * 50) / 100 : total
  return { iPaid, owed }
}
