import { http } from '@/services/api'
import type { SubscriptionInput, SubscriptionStatus, SubscriptionsData } from '@/types/subscription'

const base = (id: number) => `/trackers/${id}/subscriptions`

export const subscriptionService = {
  list: (id: number) => http.get<SubscriptionsData>(base(id)),
  add: (id: number, input: SubscriptionInput) => http.post<SubscriptionsData>(base(id), input),
  paid: (id: number, subId: number) => http.post<SubscriptionsData>(`${base(id)}/${subId}/paid`),
  setStatus: (id: number, subId: number, status: SubscriptionStatus) =>
    http.post<SubscriptionsData>(`${base(id)}/${subId}/status`, { status }),
}
