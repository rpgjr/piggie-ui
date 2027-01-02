import { http } from '@/services/api'
import type { DebtData, DebtReceipt, DebtEntryInput, DebtPaymentInput, DebtSettleInput } from '@/types/debt'

const base = (id: number) => `/trackers/${id}/debts`

export const debtService = {
  list: (id: number) => http.get<DebtData>(base(id)),
  receipts: (id: number) => http.get<DebtReceipt[]>(`${base(id)}/receipts`),
  add: (id: number, input: DebtEntryInput) => http.post<DebtData>(base(id), input),
  update: (id: number, entryId: number, input: DebtEntryInput) => http.put<DebtData>(`${base(id)}/${entryId}`, input),
  settle: (id: number, input: DebtSettleInput) => http.post<DebtData>(`${base(id)}/settle`, input),
  offset: (id: number, input: DebtSettleInput) => http.post<DebtData>(`${base(id)}/offset`, input),
  remove: (id: number, entryId: number) => http.del<DebtData>(`${base(id)}/${entryId}`),
  pay: (id: number, entryId: number, input: DebtPaymentInput) => http.post<DebtData>(`${base(id)}/${entryId}/payments`, input),
  payRemaining: (id: number, entryId: number) => http.post<DebtData>(`${base(id)}/${entryId}/pay-remaining`),
  voidPayment: (id: number, entryId: number, paymentId: number) => http.del<DebtData>(`${base(id)}/${entryId}/payments/${paymentId}`),
}
