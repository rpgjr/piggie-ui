import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DASHBOARD_KEY } from '@/hooks/useDashboard'
import { subscriptionService } from '@/services/subscriptionService'
import type { SubscriptionInput, SubscriptionStatus } from '@/types/subscription'

const key = (id: number) => ['subscriptions', id]

export const useSubscriptions = (id: number) => useQuery({ queryKey: key(id), queryFn: () => subscriptionService.list(id) })

function useSubMutation<V>(id: number, fn: (vars: V) => ReturnType<typeof subscriptionService.list>, success?: string) {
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

export const useAddSubscription = (id: number) => useSubMutation(id, (input: SubscriptionInput) => subscriptionService.add(id, input), 'Subscription added')
export const useUpdateSubscription = (id: number) =>
  useSubMutation(id, ({ subId, input }: { subId: number; input: SubscriptionInput }) => subscriptionService.update(id, subId, input), 'Subscription updated')
export const useUndoSubscriptionPayment = (id: number) =>
  useSubMutation(id, ({ subId, paymentId }: { subId: number; paymentId: number }) => subscriptionService.undo(id, subId, paymentId), 'Payment undone')
export const usePaySubscription = (id: number) => useSubMutation(id, (subId: number) => subscriptionService.paid(id, subId), 'Marked as paid')
export const useSetSubscriptionStatus = (id: number) =>
  useSubMutation(id, ({ subId, status }: { subId: number; status: SubscriptionStatus }) => subscriptionService.setStatus(id, subId, status), 'Subscription updated')
