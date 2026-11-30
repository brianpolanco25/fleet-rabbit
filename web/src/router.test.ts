import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from './router'
import { useAuth } from './stores/auth'

const demo = { token: 't', expires_at: '', user: { id: 1, email: 'a@b.do', name: 'A', role: 'admin' as const, tenant: { id: 1, name: 'T' } } }

function setup(loggedIn: boolean) {
  setActivePinia(createPinia())
  if (loggedIn) useAuth().session = demo
  return createAppRouter(createMemoryHistory())
}

beforeEach(() => localStorage.clear())

describe('router', () => {
  it('sin sesión redirige a /login con redirect', async () => {
    const r = setup(false)
    await r.push('/vehiculos')
    expect(r.currentRoute.value.fullPath).toBe('/login?redirect=/vehiculos')
  })
  it('con sesión /login va a /mapa', async () => {
    const r = setup(true)
    await r.push('/login')
    expect(r.currentRoute.value.path).toBe('/mapa')
  })
  it('/ y rutas desconocidas van a /mapa', async () => {
    const r = setup(true)
    await r.push('/')
    expect(r.currentRoute.value.path).toBe('/mapa')
    await r.push('/nada/raro')
    expect(r.currentRoute.value.path).toBe('/mapa')
  })
})
