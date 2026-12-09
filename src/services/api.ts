const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export class ApiError extends Error {
  status: number
  code: string
  fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

// The access token lives in memory only. The refresh token is an httpOnly cookie the browser sends by itself.
let accessToken: string | null = null
export function setAccessToken(token: string | null) {
  accessToken = token
}

// AuthContext registers this so a 401 can try one silent refresh before giving up.
let refresher: (() => Promise<boolean>) | null = null
export function registerRefresher(fn: (() => Promise<boolean>) | null) {
  refresher = fn
}

const NO_RETRY = ['/auth/login', '/auth/refresh', '/auth/logout']

function send(path: string, init: RequestInit) {
  const headers = new Headers(init.headers)
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  return fetch(`${BASE_URL}/api${path}`, { ...init, headers, credentials: 'include' })
}

async function toError(res: Response) {
  try {
    const body = (await res.json()) as { code?: string; message?: string; fields?: Record<string, string> }
    return new ApiError(res.status, body.code ?? 'ERROR', body.message ?? 'Something went wrong.', body.fields ?? {})
  } catch {
    return new ApiError(res.status, 'ERROR', 'Something went wrong.')
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res = await send(path, init)
  if (res.status === 401 && refresher && !NO_RETRY.includes(path)) {
    if (await refresher()) res = await send(path, init)
  }
  if (!res.ok) throw await toError(res)
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T)
}

const body = (data: unknown) => (data === undefined ? undefined : JSON.stringify(data))

export const http = {
  get: <T>(path: string) => api<T>(path),
  post: <T>(path: string, data?: unknown) => api<T>(path, { method: 'POST', body: body(data) }),
  patch: <T>(path: string, data?: unknown) => api<T>(path, { method: 'PATCH', body: body(data) }),
  put: <T>(path: string, data?: unknown) => api<T>(path, { method: 'PUT', body: body(data) }),
  del: <T>(path: string) => api<T>(path, { method: 'DELETE' }),
}
