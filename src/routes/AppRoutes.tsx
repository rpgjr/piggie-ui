import { Navigate, Route, Routes } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { TrackersLayout } from '@/layouts/TrackersLayout'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { AdminUsersPage } from '@/pages/admin/AdminUsersPage'
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { PlanPage } from '@/pages/installment/PlanPage'
import { ArchivedPage } from '@/pages/trackers/ArchivedPage'
import { PersonalPage } from '@/pages/trackers/PersonalPage'
import { SharedPage } from '@/pages/trackers/SharedPage'
import { TrackerPage } from '@/pages/trackers/TrackerPage'
import { TrackerSettingsPage } from '@/pages/trackers/TrackerSettingsPage'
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
          <Route element={<TrackersLayout />}>
            <Route path={ROUTES.home} element={<DashboardPage />} />
            <Route path={ROUTES.personal} element={<PersonalPage />} />
            <Route path={ROUTES.shared} element={<SharedPage />} />
            <Route path={ROUTES.archived} element={<ArchivedPage />} />
          </Route>
          <Route path={ROUTES.trackerPattern} element={<TrackerPage />} />
          <Route path={ROUTES.planPattern} element={<PlanPage />} />
          <Route path={ROUTES.trackerSettingsPattern} element={<TrackerSettingsPage />} />
          <Route element={<RequireAdmin />}>
            <Route path={ROUTES.adminUsers} element={<AdminUsersPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={ROUTES.home} replace />} />
    </Routes>
  )
}
