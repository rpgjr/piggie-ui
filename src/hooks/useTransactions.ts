import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { transactionService } from '@/services/transactionService'
import type { CategoryGroup, TransactionInput } from '@/types/transaction'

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

function useLedgerMutation<V, R>(trackerId: number, fn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries({ queryKey: ledger(trackerId) }) })
}

export const useAddTransaction = (trackerId: number) =>
  useLedgerMutation(trackerId, (input: TransactionInput) => transactionService.create(trackerId, input))
export const useEditTransaction = (trackerId: number) =>
  useLedgerMutation(trackerId, ({ id, input }: { id: number; input: TransactionInput }) =>
    transactionService.update(trackerId, id, input),
  )
export const useDeleteTransaction = (trackerId: number) =>
  useLedgerMutation(trackerId, (id: number) => transactionService.remove(trackerId, id))
export const useAddCategory = (trackerId: number) =>
  useLedgerMutation(trackerId, ({ name, group }: { name: string; group: CategoryGroup }) =>
    transactionService.createCategory(trackerId, name, group),
  )
