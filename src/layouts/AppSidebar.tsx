import type { ReactNode } from 'react'
import { FiArchive, FiGrid, FiShield, FiUser, FiUsers } from 'react-icons/fi'
import { NavLink } from 'react-router-dom'
import logo from '@/assets/images/piggie-logo.webp'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/utils/cn'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring',
    isActive ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  )

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      {children}
    </div>
  )
}

/** The menu. The desktop sidebar and the phone drawer both show this. `onNavigate` lets the drawer close after a link is used. */
export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { user } = useAuth()
  const icon = (Icon: typeof FiGrid) => <Icon aria-hidden size={20} className="shrink-0" />

  return (
    <div className="flex h-full flex-col gap-6 p-4">
      <NavLink
        to={ROUTES.home}
        onClick={onNavigate}
        className="flex h-11 items-center gap-2 px-1 focus-visible:outline-2 focus-visible:outline-ring"
        aria-label="Piggie home"
      >
        <img src={logo} alt="" width={28} height={30} className="h-8 w-auto" />
        <span className="text-lg font-bold">Piggie</span>
      </NavLink>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-6 overflow-y-auto">
        <Section title="Trackers">
          <NavLink to={ROUTES.home} end onClick={onNavigate} className={linkClass}>
            {icon(FiGrid)} Dashboard
          </NavLink>
          <NavLink to={ROUTES.personal} onClick={onNavigate} className={linkClass}>
            {icon(FiUser)} Personal
          </NavLink>
          <NavLink to={ROUTES.shared} onClick={onNavigate} className={linkClass}>
            {icon(FiUsers)} Shared
          </NavLink>
          <NavLink to={ROUTES.archived} onClick={onNavigate} className={linkClass}>
            {icon(FiArchive)} Archived
          </NavLink>
        </Section>
        {user?.role === 'ADMIN' && (
          <Section title="Admin">
            <NavLink to={ROUTES.adminUsers} onClick={onNavigate} className={linkClass}>
              {icon(FiShield)} Users
            </NavLink>
          </Section>
        )}
      </nav>
    </div>
  )
}
