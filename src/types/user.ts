export type Role = 'ADMIN' | 'CREATOR' | 'VIEWER'

export interface User {
  id: number
  username: string
  displayName: string
  role: Role
  status: 'ACTIVE' | 'DISABLED'
  mustChangePassword: boolean
  lastLoginAt: string | null
  createdAt: string
}

export interface CreateUserInput {
  username: string
  displayName: string
  password: string
  role: Exclude<Role, 'ADMIN'>
}

export interface UpdateUserInput {
  username?: string
  displayName?: string
  role?: Exclude<Role, 'ADMIN'>
}
