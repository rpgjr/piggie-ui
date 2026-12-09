import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DASHBOARD_KEY } from '@/hooks/useDashboard'
import { transactionService } from '@/services/transactionService'
import type { CategoryGroup, ReimburseInput, TransactionInput } from '@/types/transaction'

/** All of a tracker's ledger queries start with ['ledger', trackerId], so one invalidation refreshes them together. */
const ledger = (trackerId: number) => ['ledger', trackerId]

export const useTransactions = (trackerId: number, from: string, to: string) =>
  useQuery({
    queryKey: [...ledger(trackerId), 'list', from, to],
    queryFn: () => transactionService.list(trackerId, from, to),
    placeholderData: keepPreviousData,
  })

export const useSummary = (trackerId: number, from: string, to: string) =>
  useQuery({
    queryKey: [...ledger(trackerId), 'summary', from, to],
    queryFn: () => transactionService.summary(trackerId, from, to),
    placeholderData: keepPreviousData,
  })

export const useCategories = (trackerId: number) =>
  useQuery({ queryKey: [...ledger(trackerId), 'categories'], queryFn: () => transactionService.categories(trackerId) })

export const useOwed = (trackerId: number, enabled: boolean) =>
  useQuery({ queryKey: [...ledger(trackerId), 'owed'], queryFn: () => transactionService.owed(trackerId), enabled })

function useLedgerMutation<V, R>(trackerId: number, fn: (vars: V) => Promise<R>, success?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { success },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ledger(trackerId) })
      queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY })
      // Money in with no income item adds one to the budget of this cutoff.
      queryClient.invalidateQueries({ queryKey: ['budget'] })
    },
  })
}

export const useAddTransaction = (trackerId: number) =>
  useLedgerMutation(trackerId, (input: TransactionInput) => transactionService.create(trackerId, input), 'Entry added')
export const useEditTransaction = (trackerId: number) =>
  useLedgerMutation(trackerId, ({ id, input }: { id: number; input: TransactionInput }) =>
    transactionService.update(trackerId, id, input),
    'Entry updated',
  )
export const useDeleteTransaction = (trackerId: number) =>
  useLedgerMutation(trackerId, (id: number) => transactionService.remove(trackerId, id), 'Entry deleted')
export const useAddCategory = (trackerId: number) =>
  useLedgerMutation(trackerId, ({ name, group }: { name: string; group: CategoryGroup }) =>
    transactionService.createCategory(trackerId, name, group),
    'Category added',
  )
export const useReimburse = (trackerId: number) =>
  useLedgerMutation(trackerId, (input: ReimburseInput) => transactionService.reimburse(trackerId, input), 'Payout posted')
export const useUndoReimbursement = (trackerId: number) =>
  useLedgerMutation(trackerId, (expenseId: number) => transactionService.undoReimbursement(trackerId, expenseId), 'Reimbursement undone')
