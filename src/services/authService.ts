import { http, setAccessToken } from '@/services/api'
import type { AuthResponse } from '@/types/auth'

// One refresh at a time: the server rotates the cookie on every call, so two calls with the same
// cookie would look like a stolen token and end the session (React StrictMode runs effects twice).
let inflight: Promise<AuthResponse | null> | null = null

export const authService = {
  async login(username: string, password: string) {
    const res = await http.post<AuthResponse>('/auth/login', { username, password })
    setAccessToken(res.accessToken)
    return res
  },

  refresh(): Promise<AuthResponse | null> {
    inflight ??= http
      .post<AuthResponse>('/auth/refresh')
      .then((res) => {
        setAccessToken(res.accessToken)
        return res
      })
      .catch(() => {
        setAccessToken(null)
        return null
      })
      .finally(() => {
        inflight = null
      })
    return inflight
  },

  async logout() {
    try {
      await http.post('/auth/logout')
    } finally {
      setAccessToken(null)
    }
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const res = await http.post<AuthResponse>('/auth/change-password', { currentPassword, newPassword })
    setAccessToken(res.accessToken)
    return res
  },
}
