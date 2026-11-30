import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useAuth } from './auth'

const session = { token: 't0k', expires_at: '2030-01-01T00:00:00Z', user: { id: 1, email: 'a@b.do', name: 'Ana', role: 'admin', tenant: { id: 1, name: 'T' } } }
const reply = (status: number, body?: unknown) => Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status }))
const NET = 'No pudimos conectar con el servidor. Revisa que la api esté corriendo e intenta de nuevo.'

beforeEach(() => {
  setActivePinia(createPinia())
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('auth store', () => {
  it('login 200 llama al contrato y guarda sesión', async () => {
    const f = vi.fn(() => reply(200, session))
    vi.stubGlobal('fetch', f)
    const a = useAuth()
    await a.login('a@b.do', 'x')
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/auth/login')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ email: 'a@b.do', password: 'x' })
    expect(a.session?.token).toBe('t0k')
    expect(a.isLoggedIn).toBe(true)
  })

  it.each([
    ['401', () => reply(401, { code: 'invalid_credentials', message: 'otro' }), 'Correo o contraseña incorrectos. Revísalos e intenta de nuevo.'],
    ['429', () => reply(429, {}), 'Demasiados intentos. Espera un minuto e intenta de nuevo.'],
    ['500', () => reply(500, {}), NET],
    ['502 proxy', () => reply(502), NET],
    ['red', () => Promise.reject(new TypeError('fail')), NET],
    ['400 con message', () => reply(400, { code: 'bad', message: 'Correo inválido.' }), 'Correo inválido.'],
    ['400 sin message', () => reply(400, { error: 'x' }), 'Algo salió mal (HTTP 400). Intenta de nuevo.'],
  ])('login falla: %s', async (_n, r, msg) => {
    vi.stubGlobal('fetch', vi.fn(r))
    const a = useAuth()
    await expect(a.login('a@b.do', 'x')).rejects.toThrow(msg)
    expect(a.session).toBeNull()
  })

  it('logout manda Bearer y limpia la sesión aunque falle', async () => {
    const f = vi.fn().mockReturnValueOnce(reply(200, session)).mockReturnValueOnce(Promise.reject(new Error('x')))
    vi.stubGlobal('fetch', f)
    const a = useAuth()
    await a.login('a@b.do', 'x')
    await a.logout()
    const [url, init] = f.mock.calls[1] as unknown as [string, RequestInit]
    expect(url).toBe('/api/v1/auth/logout')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer t0k')
    expect(a.session).toBeNull()
  })

  it('modo demo: sesión «Usuario demo» sin red', async () => {
    vi.stubEnv('VITE_DEMO_LOGIN', '1')
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    const a = useAuth()
    await a.login('cualquiera@x.do', 'y')
    expect(a.session?.user).toMatchObject({ name: 'Usuario demo', role: 'admin', email: 'cualquiera@x.do' })
    await a.logout()
    expect(f).not.toHaveBeenCalled()
  })
})
