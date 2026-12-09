import { useQuery } from '@tanstack/react-query'
import { dashboardService } from '@/services/dashboardService'

export const DASHBOARD_KEY = ['dashboard']

export const useDashboard = () => useQuery({ queryKey: DASHBOARD_KEY, queryFn: dashboardService.get })
