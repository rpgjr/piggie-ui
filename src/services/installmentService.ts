import { http } from '@/services/api'
import type { InstallmentPlan, PlanEdit, PlanInput } from '@/types/installment'

const base = (id: number) => `/trackers/${id}/installments`

export const installmentService = {
  list: (id: number) => http.get<InstallmentPlan[]>(base(id)),
  add: (id: number, input: PlanInput) => http.post<InstallmentPlan[]>(base(id), input),
  update: (id: number, planId: number, input: PlanEdit) => http.put<InstallmentPlan[]>(`${base(id)}/${planId}`, input),
  remove: (id: number, planId: number) => http.del<InstallmentPlan[]>(`${base(id)}/${planId}`),
  pay: (id: number, planId: number, paymentId: number) =>
    http.post<InstallmentPlan[]>(`${base(id)}/${planId}/payments/${paymentId}/pay`, {}),
  setSharePaid: (id: number, planId: number, paymentId: number, userId: number, paid: boolean) =>
    http.post<InstallmentPlan[]>(`${base(id)}/${planId}/payments/${paymentId}/shares/${userId}/${paid ? 'pay' : 'unpay'}`),
  unpay: (id: number, planId: number, paymentId: number) =>
    http.post<InstallmentPlan[]>(`${base(id)}/${planId}/payments/${paymentId}/unpay`),
}
