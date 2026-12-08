import { createContext } from 'react'
import type { User } from '@/types/user'

export type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

export interface AuthState {
  user: User | null
  status: AuthStatus
  login: (username: string, password: string) => Promise<User>
  logout: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)
