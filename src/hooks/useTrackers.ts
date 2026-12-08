import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { trackerService } from '@/services/trackerService'
import type { AddMemberInput, TrackerRole, UpdateTrackerInput } from '@/types/tracker'

const LIST = ['trackers']
const one = (id: number) => ['trackers', 'one', id]
const members = (id: number) => ['trackers', 'members', id]

export const useTrackers = (archived = false) =>
  useQuery({ queryKey: [...LIST, 'list', archived], queryFn: () => trackerService.list(archived) })

export const useTracker = (id: number) => useQuery({ queryKey: one(id), queryFn: () => trackerService.get(id) })

export const useMembers = (id: number) => useQuery({ queryKey: members(id), queryFn: () => trackerService.members(id) })

/** Every tracker query starts with 'trackers', so one invalidation refreshes the list, the detail and the members. */
function useRefreshing<V, R>(fn: (vars: V) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => queryClient.invalidateQueries({ queryKey: LIST }) })
}

export const useCreateTracker = () => useRefreshing(trackerService.create)
export const useUpdateTracker = () =>
  useRefreshing(({ id, input }: { id: number; input: UpdateTrackerInput }) => trackerService.update(id, input))
export const useArchiveTracker = () => useRefreshing(trackerService.archive)
export const useRestoreTracker = () => useRefreshing(trackerService.restore)
export const useAddMember = () =>
  useRefreshing(({ id, input }: { id: number; input: AddMemberInput }) => trackerService.addMember(id, input))
export const useChangeRole = () =>
  useRefreshing(({ id, userId, role }: { id: number; userId: number; role: Exclude<TrackerRole, 'OWNER'> }) =>
    trackerService.changeRole(id, userId, role),
  )
export const useRemoveMember = () =>
  useRefreshing(({ id, userId }: { id: number; userId: number }) => trackerService.removeMember(id, userId))
