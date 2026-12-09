import { http } from '@/services/api'
import type { Dashboard } from '@/types/dashboard'

export const dashboardService = { get: () => http.get<Dashboard>('/dashboard') }
