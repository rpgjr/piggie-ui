import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Spinner } from '@/components/common/feedback'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'

/** Sends anonymous visitors to the login page, and people with a temporary password to change it first. */
export function RequireAuth() {
  const { user, status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <Spinner label="Loading" className="min-h-screen" />
  if (!user) return <Navigate to={ROUTES.login} replace state={{ from: location.pathname }} />
  if (user.mustChangePassword && location.pathname !== ROUTES.changePassword) {
    return <Navigate to={ROUTES.changePassword} replace />
  }
  return <Outlet />
}
