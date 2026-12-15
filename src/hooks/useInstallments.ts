import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DASHBOARD_KEY } from '@/hooks/useDashboard'
import { installmentService } from '@/services/installmentService'
import type { PlanEdit, PlanInput } from '@/types/installment'

const key = (id: number) => ['installments', id]

export const useInstallments = (id: number) => useQuery({ queryKey: key(id), queryFn: () => installmentService.list(id) })

function usePlanMutation<V>(id: number, fn: (vars: V) => ReturnType<typeof installmentService.list>, success?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { success },
    onSuccess: (data) => {
      queryClient.setQueryData(key(id), data)
      queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}

export const useAddPlan = (id: number) => usePlanMutation(id, (input: PlanInput) => installmentService.add(id, input), 'Plan added')
export const useUpdatePlan = (id: number) =>
  usePlanMutation(id, ({ planId, input }: { planId: number; input: PlanEdit }) => installmentService.update(id, planId, input), 'Plan updated')
export const useRemovePlan = (id: number) => usePlanMutation(id, (planId: number) => installmentService.remove(id, planId), 'Plan removed')
export const usePayInstallment = (id: number) =>
  usePlanMutation(id, ({ planId, paymentId }: { planId: number; paymentId: number }) => installmentService.pay(id, planId, paymentId), 'Payment marked as paid')
export const useSetSharePaid = (id: number) =>
  usePlanMutation(
    id,
    ({ planId, paymentId, userId, paid }: { planId: number; paymentId: number; userId: number; paid: boolean }) =>
      installmentService.setSharePaid(id, planId, paymentId, userId, paid),
    'Payment updated',
  )
export const useUnpayInstallment = (id: number) =>
  usePlanMutation(id, ({ planId, paymentId }: { planId: number; paymentId: number }) => installmentService.unpay(id, planId, paymentId), 'Payment marked as unpaid')
