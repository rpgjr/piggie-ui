import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { FiMenu, FiX } from 'react-icons/fi'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import logo from '@/assets/images/piggie-logo.webp'
import { UserMenu } from '@/components/common/navigation'
import { ROUTES } from '@/constants/routes'
import { useAuth } from '@/hooks/useAuth'
import { AppSidebar } from '@/layouts/AppSidebar'

const iconButton =
  'flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'

/** The sidebar holds the pages. The top bar holds the account menu: change password, theme and log out. */
export function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [drawerOpen, setDrawerOpen] = useState(false)

  async function onLogout() {
    await logout()
    navigate(ROUTES.login, { replace: true })
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh border-r border-border bg-card lg:block">
        <AppSidebar />
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-card px-2 lg:px-6">
          <div className="flex min-w-0 items-center gap-1 lg:hidden">
            <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
              <Dialog.Trigger aria-label="Open menu" className={iconButton}>
                <FiMenu aria-hidden size={22} />
              </Dialog.Trigger>
              <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
                <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-border bg-card text-card-foreground shadow-xl">
                  <Dialog.Title className="sr-only">Menu</Dialog.Title>
                  <Dialog.Description className="sr-only">Pages</Dialog.Description>
                  <Dialog.Close aria-label="Close menu" className={`${iconButton} absolute right-2 top-4`}>
                    <FiX aria-hidden size={20} />
                  </Dialog.Close>
                  <AppSidebar onNavigate={() => setDrawerOpen(false)} />
                </Dialog.Content>
              </Dialog.Portal>
            </Dialog.Root>
            <Link to={ROUTES.home} className="flex h-11 items-center gap-2 px-1" aria-label="Piggie home">
              <img src={logo} alt="" width={28} height={30} className="h-8 w-auto" />
              <span className="text-lg font-bold">Piggie</span>
            </Link>
          </div>

          <div className="ml-auto">
            <UserMenu
              name={user?.displayName ?? ''}
              onChangePassword={() => navigate(ROUTES.changePassword)}
              onLogout={onLogout}
            />
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 py-6 lg:px-8 xl:max-w-7xl">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
