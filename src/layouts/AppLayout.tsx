import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { FiKey, FiLogOut } from 'react-icons/fi'
import logo from '@/assets/images/piggie-logo.webp'
import { ThemeToggle } from '@/components/common/navigation'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/utils/cn'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-11 items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring',
    isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  )

export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function onLogout() {
    await logout()
    navigate(ROUTES.login, { replace: true })
  }

  return (
    <div className="min-h-dvh">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 px-4 py-1">
          <NavLink to={ROUTES.home} className="flex h-11 items-center gap-2 pr-2" aria-label="Piggie home">
            <img src={logo} alt="" width={28} height={30} className="h-8 w-auto" />
            <span className="text-lg font-bold">Piggie</span>
          </NavLink>
          <nav aria-label="Main" className="order-last flex w-full gap-1 overflow-x-auto sm:order-none sm:w-auto sm:flex-1">
            <NavLink to={ROUTES.home} end className={linkClass}>
              Trackers
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to={ROUTES.adminUsers} className={linkClass}>
                Users
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:ml-0">
            <span className="hidden text-sm text-muted-foreground sm:inline">{user?.displayName}</span>
            <NavLink
              to={ROUTES.changePassword}
              aria-label="Change password"
              title="Change password"
              className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <FiKey aria-hidden size={20} />
            </NavLink>
            <ThemeToggle />
            <button
              type="button"
              onClick={onLogout}
              aria-label="Log out"
              title="Log out"
              className="flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <FiLogOut aria-hidden size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
