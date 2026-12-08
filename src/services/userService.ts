import { http } from '@/services/api'
import type { CreateUserInput, UpdateUserInput, User } from '@/types/user'

// Admin only. The server answers 403 for anyone else.
export const userService = {
  list: () => http.get<User[]>('/admin/users'),
  create: (input: CreateUserInput) => http.post<User>('/admin/users', input),
  update: (id: number, input: UpdateUserInput) => http.patch<User>(`/admin/users/${id}`, input),
  resetPassword: (id: number, password: string) => http.post<void>(`/admin/users/${id}/reset-password`, { password }),
  remove: (id: number) => http.del<void>(`/admin/users/${id}`),
}
