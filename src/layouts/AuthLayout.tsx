import { Outlet } from 'react-router-dom'
import logo from '@/assets/images/piggie-logo.webp'
import { ThemeToggle } from '@/components/common/navigation'

/** Centered shell for login and change password. */
export function AuthLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="flex justify-end p-2">
        <ThemeToggle />
      </div>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 pb-10">
        <div className="flex flex-col items-center gap-2">
          <img src={logo} alt="" width={96} height={103} className="h-24 w-auto" />
          <p className="text-2xl font-bold">Piggie</p>
        </div>
        <Outlet />
      </main>
    </div>
  )
}
