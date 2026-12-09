import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { DASHBOARD_KEY } from '@/hooks/useDashboard'
import { trackerService } from '@/services/trackerService'
import type { AddMemberInput, TrackerRole, UpdateTrackerInput } from '@/types/tracker'

const LIST = ['trackers']
const one = (id: number) => ['trackers', 'one', id]
const members = (id: number) => ['trackers', 'members', id]

export const useTrackers = (archived = false) =>
  useQuery({ queryKey: [...LIST, 'list', archived], queryFn: () => trackerService.list(archived) })

export const useTracker = (id: number, enabled = true) =>
  useQuery({ queryKey: one(id), queryFn: () => trackerService.get(id), enabled })

export const useMembers = (id: number) => useQuery({ queryKey: members(id), queryFn: () => trackerService.members(id) })

/** Every tracker query starts with 'trackers', so one invalidation refreshes the list, the detail and the members. */
function useRefreshing<V, R>(fn: (vars: V) => Promise<R>, success?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    meta: { success },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: LIST })
      queryClient.invalidateQueries({ queryKey: DASHBOARD_KEY })
    },
  })
}

export const useCreateTracker = () => useRefreshing(trackerService.create, 'Tracker created')
export const useUpdateTracker = () =>
  useRefreshing(({ id, input }: { id: number; input: UpdateTrackerInput }) => trackerService.update(id, input), 'Changes saved')
export const useArchiveTracker = () => useRefreshing(trackerService.archive, 'Tracker archived')
export const useRestoreTracker = () => useRefreshing(trackerService.restore, 'Tracker restored')
export const useAddMember = () =>
  useRefreshing(({ id, input }: { id: number; input: AddMemberInput }) => trackerService.addMember(id, input), 'Member added')
export const useChangeRole = () =>
  useRefreshing(({ id, userId, role }: { id: number; userId: number; role: Exclude<TrackerRole, 'OWNER'> }) =>
    trackerService.changeRole(id, userId, role),
    'Role changed',
  )
export const useRemoveMember = () =>
  useRefreshing(({ id, userId }: { id: number; userId: number }) => trackerService.removeMember(id, userId), 'Member removed')
