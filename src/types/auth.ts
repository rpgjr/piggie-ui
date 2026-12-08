import type { User } from '@/types/user'

export interface AuthResponse {
  accessToken: string
  expiresInSeconds: number
  user: User
}
