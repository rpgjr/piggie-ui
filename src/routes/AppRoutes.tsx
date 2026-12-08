import { Navigate, Route, Routes } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { MyTrackersPage } from '@/pages/trackers/MyTrackersPage'
import { TrackerPage } from '@/pages/trackers/TrackerPage'
import { GuestOnly } from '@/routes/GuestOnly'
import { RequireAdmin } from '@/routes/RequireAdmin'
import { RequireAuth } from '@/routes/RequireAuth'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.login} element={<LoginPage />} />
        </Route>
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.changePassword} element={<ChangePasswordPage />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path={ROUTES.home} element={<MyTrackersPage />} />
          <Route path={ROUTES.trackerPattern} element={<TrackerPage />} />
          <Route element={<RequireAdmin />}>
            <Route path={ROUTES.adminUsers} element={<AdminUsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
    </Routes>
  )
}
