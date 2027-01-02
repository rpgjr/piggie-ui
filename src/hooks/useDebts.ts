import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DASHBOARD_KEY } from '@/hooks/useDashboard'
import { debtService } from '@/services/debtService'
import type { DebtEntryInput, DebtPaymentInput, DebtSettleInput } from '@/types/debt'

const key = (id: number) => ['debt', id]

const receiptsKey = (id: number) => ['debt-receipts', id]

/** Every settling up of the tracker, newest first. */
export const useDebtReceipts = (id: number) => useQuery({ queryKey: receiptsKey(id), queryFn: () => debtService.receipts(id) })

export const useDebts = (id: number) => useQuery({ queryKey: key(id), queryFn: () => debtService.list(id) })

/** Every debt call answers with the fresh list, so it goes straight into the cache. The dashboard totals change too. */
function useDebtMutation<V>(id: number, fn: (vars: V) => ReturnType<typeof debtService.list>, success?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { success },
    onSuccess: (data) => {
      queryClient.setQueryData(key(id), data)
      queryClient.invalidateQueries({ queryKey: receiptsKey(id) })
      queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}

export const useAddDebt = (id: number) => useDebtMutation(id, (input: DebtEntryInput) => debtService.add(id, input), 'Debt added')
export const useUpdateDebt = (id: number) =>
  useDebtMutation(id, ({ entryId, input }: { entryId: number; input: DebtEntryInput }) => debtService.update(id, entryId, input), 'Debt saved')
export const useSettleDebts = (id: number) => useDebtMutation(id, (input: DebtSettleInput) => debtService.settle(id, input), 'Settled')
export const useOffsetDebts = (id: number) => useDebtMutation(id, (input: DebtSettleInput) => debtService.offset(id, input), 'Debts offset')
export const useRemoveDebt = (id: number) => useDebtMutation(id, (entryId: number) => debtService.remove(id, entryId), 'Debt removed')
export const usePayDebt = (id: number) =>
  useDebtMutation(id, ({ entryId, input }: { entryId: number; input: DebtPaymentInput }) => debtService.pay(id, entryId, input), 'Payment recorded')
export const usePayRemaining = (id: number) => useDebtMutation(id, (entryId: number) => debtService.payRemaining(id, entryId), 'Paid in full')
export const useVoidPayment = (id: number) =>
  useDebtMutation(
    id,
    ({ entryId, paymentId }: { entryId: number; paymentId: number }) => debtService.voidPayment(id, entryId, paymentId),
    'Payment voided',
  )
