import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DASHBOARD_KEY } from '@/hooks/useDashboard'
import { budgetService } from '@/services/budgetService'
import type { SaveItem } from '@/types/budget'
import type { CategoryGroup } from '@/types/transaction'

const key = (id: number) => ['budget', id]

export const useBudgetSetup = (id: number) => useQuery({ queryKey: [...key(id), 'setup'], queryFn: () => budgetService.setup(id) })

export const useBudgetPeriod = (id: number, month: string, slot: number) =>
  useQuery({
    queryKey: [...key(id), 'period', month, slot],
    queryFn: () => budgetService.period(id, month, slot),
    placeholderData: keepPreviousData,
  })

/** Setup and period data both start with ['budget', id]. A saved budget also adds Expense trackers, so trackers refresh too. */
function useBudgetMutation<V, R>(id: number, fn: (vars: V) => Promise<R>, alsoTrackers = false, success?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { success },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: key(id) })
      queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY })
      if (alsoTrackers) await queryClient.invalidateQueries({ queryKey: ['trackers'] })
    },
  })
}

export const useAddDefaults = (id: number) => useBudgetMutation(id, () => budgetService.addDefaults(id), false, 'Sections added')
export const useAddSection = (id: number) =>
  useBudgetMutation(id, ({ name, kind }: { name: string; kind: CategoryGroup }) => budgetService.addSection(id, name, kind), false, 'Section added')
export const useRemoveSection = (id: number) => useBudgetMutation(id, (sectionId: number) => budgetService.removeSection(id, sectionId), false, 'Section removed')

/** Saves the whole cutoff. If it already has its expense tracker, the server brings that up to date in the same step. */
export const useSaveBudget = (id: number, month: string, slot: number) =>
  useBudgetMutation(id, (items: SaveItem[]) => budgetService.saveBudget(id, month, slot, items), true)

/** Creates the cutoff's one expense tracker. The budget has to be saved first. */
export const useCreateExpense = (id: number, month: string, slot: number) =>
  useBudgetMutation(id, () => budgetService.createExpense(id, month, slot), true, 'Expense tracker created')

/** Which of the chosen cutoffs already have a budget, for the override checkbox. */
export const useApplyPreview = (id: number, month: string, slot: number, months: string[], slots: number[], repeat: boolean, enabled: boolean) =>
  useQuery({
    queryKey: [...key(id), 'apply-preview', month, slot, months, slots, repeat],
    queryFn: () => budgetService.previewApply(id, month, slot, months, slots, repeat),
    enabled,
  })

export const useStopRepeat = (id: number) => useBudgetMutation(id, (seriesId: number) => budgetService.stopRepeat(id, seriesId), false, 'This budget no longer repeats')

export const useApplyBudget = (id: number, month: string, slot: number) =>
  useBudgetMutation(
    id,
    ({ months, slots, repeat, overwrite, publish }: { months: string[]; slots: number[]; repeat: boolean; overwrite: boolean; publish: boolean }) =>
      budgetService.apply(id, month, slot, months, slots, repeat, overwrite, publish),
    true,
  )
