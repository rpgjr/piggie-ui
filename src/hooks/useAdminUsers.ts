import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { userService } from '@/services/userService'
import type { UpdateUserInput } from '@/types/user'

const KEY = ['admin', 'users']

export function useAdminUsers() {
  return useQuery({ queryKey: KEY, queryFn: userService.list })
}

function useRefreshingMutation<V, R>(fn: (vars: V) => Promise<R>, success?: string) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: fn, meta: { success }, onSuccess: () => queryClient.invalidateQueries({ queryKey: KEY }) })
}

export const useCreateUser = () => useRefreshingMutation(userService.create, 'User created')
export const useUpdateUser = () =>
  useRefreshingMutation(({ id, input }: { id: number; input: UpdateUserInput }) => userService.update(id, input), 'User updated')
export const useResetPassword = () =>
  useRefreshingMutation(({ id, password }: { id: number; password: string }) =>
    userService.resetPassword(id, password),
    'Password reset',
  )
export const useRemoveUser = () => useRefreshingMutation((id: number) => userService.remove(id), 'User removed')
