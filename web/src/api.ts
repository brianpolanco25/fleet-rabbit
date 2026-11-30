export interface User { id: number; email: string; name: string; role: 'admin' | 'despacho' | 'solo_lectura'; tenant: { id: number; name: string } }
export interface Session { token: string; expires_at: string; user: User }

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

const MSG_NETWORK = 'No pudimos conectar con el servidor. Revisa que la api esté corriendo e intenta de nuevo.'

// el texto vive tras import.meta.env.DEV para que no llegue al bundle de producción
export const DEMO_NOTICE = import.meta.env.DEV ? 'Modo demo: no hay conexión con la api. Nada de lo que ves es real.' : ''
export const isDemo = () => import.meta.env.DEV && import.meta.env.VITE_DEMO_LOGIN === '1'

export async function request<T>(path: string, init: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let res: Response
  try {
    res = await fetch('/api' + path, {
      method: init.method ?? 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError(0, MSG_NETWORK)
  }
  if (res.status >= 500) throw new ApiError(res.status, MSG_NETWORK)
  if (res.status === 401) throw new ApiError(401, 'Correo o contraseña incorrectos. Revísalos e intenta de nuevo.')
  if (res.status === 429) throw new ApiError(429, 'Demasiados intentos. Espera un minuto e intenta de nuevo.')
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new ApiError(res.status, typeof body?.message === 'string' ? body.message : `Algo salió mal (HTTP ${res.status}). Intenta de nuevo.`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export async function login(email: string, password: string): Promise<Session> {
  if (isDemo()) {
    return {
      token: 'demo',
      expires_at: new Date(Date.now() + 8 * 3600_000).toISOString(),
      user: { id: 0, name: 'Usuario demo', email, role: 'admin', tenant: { id: 0, name: 'Demo' } },
    }
  }
  return request<Session>('/v1/auth/login', { method: 'POST', body: { email, password } })
}

export async function logout(token: string): Promise<void> {
  if (isDemo()) return
  await request<void>('/v1/auth/logout', { method: 'POST', token })
}
