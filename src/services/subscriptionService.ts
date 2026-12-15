import { http } from '@/services/api'
import type { SubscriptionInput, SubscriptionStatus, SubscriptionsData } from '@/types/subscription'

const base = (id: number) => `/trackers/${id}/subscriptions`

export const subscriptionService = {
  list: (id: number) => http.get<SubscriptionsData>(base(id)),
  add: (id: number, input: SubscriptionInput) => http.post<SubscriptionsData>(base(id), input),
  update: (id: number, subId: number, input: SubscriptionInput) => http.put<SubscriptionsData>(`${base(id)}/${subId}`, input),
  undo: (id: number, subId: number, paymentId: number) =>
    http.post<SubscriptionsData>(`${base(id)}/${subId}/payments/${paymentId}/undo`),
  paid: (id: number, subId: number) => http.post<SubscriptionsData>(`${base(id)}/${subId}/paid`),
  setStatus: (id: number, subId: number, status: SubscriptionStatus) =>
    http.post<SubscriptionsData>(`${base(id)}/${subId}/status`, { status }),
}
