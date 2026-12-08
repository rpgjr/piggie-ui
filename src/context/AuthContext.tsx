import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthState, type AuthStatus } from '@/context/authContextValue'
import { registerRefresher } from '@/services/api'
import { authService } from '@/services/authService'
import type { User } from '@/types/user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  const applySession = useCallback((next: User | null) => {
    setUser(next)
    setStatus(next ? 'authenticated' : 'anonymous')
  }, [])

  useEffect(() => {
    let active = true
    // On page load the refresh cookie (if any) gives a new access token.
    authService.refresh().then((res) => {
      if (active) applySession(res?.user ?? null)
    })
    // Later, a 401 from the API tries the same silent refresh once.
    registerRefresher(async () => {
      const res = await authService.refresh()
      applySession(res?.user ?? null)
      return res !== null
    })
    return () => {
      active = false
      registerRefresher(null)
    }
  }, [applySession])

  const value = useMemo<AuthState>(
    () => ({
      user,
      status,
      async login(username, password) {
        const res = await authService.login(username, password)
        applySession(res.user)
        return res.user
      },
      async logout() {
        try {
          await authService.logout()
        } finally {
          queryClient.clear()
          applySession(null)
        }
      },
      async changePassword(currentPassword, newPassword) {
        const res = await authService.changePassword(currentPassword, newPassword)
        applySession(res.user)
      },
    }),
    [user, status, applySession, queryClient],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
