import { Navigate, Outlet } from 'react-router-dom'
import { Spinner } from '@/components/common/feedback'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

/** Login page: someone who is already logged in goes home instead. */
export function GuestOnly() {
  const { user, status } = useAuth()
  if (status === 'loading') return <Spinner label="Loading" className="min-h-screen" />
  return user ? <Navigate to={ROUTES.home} replace /> : <Outlet />
}
