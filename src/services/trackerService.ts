import { http } from '@/services/api'
import type { AddMemberInput, CreateTrackerInput, Member, Tracker, TrackerRole, UpdateTrackerInput, Invitable } from '@/types/tracker'

export const trackerService = {
  list: (archived = false) => http.get<Tracker[]>(`/trackers?archived=${archived}`),
  get: (id: number) => http.get<Tracker>(`/trackers/${id}`),
  create: (input: CreateTrackerInput) => http.post<Tracker>('/trackers', input),
  update: (id: number, input: UpdateTrackerInput) => http.patch<Tracker>(`/trackers/${id}`, input),
  archive: (id: number) => http.post<Tracker>(`/trackers/${id}/archive`),
  deletePermanently: (id: number) => http.del<void>(`/trackers/${id}`),
  restore: (id: number) => http.post<Tracker>(`/trackers/${id}/restore`),
  members: (id: number) => http.get<Member[]>(`/trackers/${id}/members`),
  people: (q: string) => http.get<Invitable[]>(`/trackers/people?q=${encodeURIComponent(q)}`),
  invitable: (id: number, q: string) => http.get<Invitable[]>(`/trackers/${id}/members/invitable?q=${encodeURIComponent(q)}`),
  addMember: (id: number, input: AddMemberInput) => http.post<Member>(`/trackers/${id}/members`, input),
  changeRole: (id: number, userId: number, role: Exclude<TrackerRole, 'OWNER'>) => http.patch<Member>(`/trackers/${id}/members/${userId}`, { role }),
  removeMember: (id: number, userId: number) => http.del<void>(`/trackers/${id}/members/${userId}`),
}
