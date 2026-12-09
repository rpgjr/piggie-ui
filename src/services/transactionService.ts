import { http } from '@/services/api'
import type { Category, CategoryGroup, Owed, ReimburseInput, Summary, Transaction, TransactionInput } from '@/types/transaction'

const range = (from: string, to: string) => `from=${from}&to=${to}`

export const transactionService = {
  list: (trackerId: number, from: string, to: string) =>
    http.get<Transaction[]>(`/trackers/${trackerId}/transactions?${range(from, to)}`),
  summary: (trackerId: number, from: string, to: string) =>
    http.get<Summary>(`/trackers/${trackerId}/summary?${range(from, to)}`),
  create: (trackerId: number, input: TransactionInput) => http.post<Transaction>(`/trackers/${trackerId}/transactions`, input),
  update: (trackerId: number, id: number, input: TransactionInput) =>
    http.put<Transaction>(`/trackers/${trackerId}/transactions/${id}`, input),
  remove: (trackerId: number, id: number) => http.del<void>(`/trackers/${trackerId}/transactions/${id}`),
  owed: (trackerId: number) => http.get<Owed[]>(`/trackers/${trackerId}/reimbursements/owed`),
  reimburse: (trackerId: number, input: ReimburseInput) => http.post<unknown>(`/trackers/${trackerId}/reimbursements`, input),
  undoReimbursement: (trackerId: number, expenseId: number) => http.del<void>(`/trackers/${trackerId}/reimbursements/expense/${expenseId}`),
  categories: (trackerId: number) => http.get<Category[]>(`/trackers/${trackerId}/categories`),
  createCategory: (trackerId: number, name: string, group: CategoryGroup) =>
    http.post<Category>(`/trackers/${trackerId}/categories`, { name, group }),
}
