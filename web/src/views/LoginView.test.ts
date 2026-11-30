import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory } from 'vue-router'
import { createAppRouter } from '../router'
import LoginView from './LoginView.vue'

async function setup() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createAppRouter(createMemoryHistory())
  router.push('/login')
  await router.isReady()
  return mount(LoginView, { global: { plugins: [pinia, router] } })
}

beforeEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('LoginView', () => {
  it('enviar vacío muestra errores y no llama a la api', async () => {
    const f = vi.fn()
    vi.stubGlobal('fetch', f)
    const w = await setup()
    await w.get('form').trigger('submit')
    expect(w.text()).toContain('Escribe tu correo.')
    expect(w.text()).toContain('Escribe tu contraseña.')
    expect(f).not.toHaveBeenCalled()
  })

  it('en curso: botón deshabilitado con «Entrando…»', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))
    const w = await setup()
    await w.findAll('input')[0].setValue('a@b.do')
    await w.findAll('input')[1].setValue('x')
    await w.get('form').trigger('submit')
    const b = w.get('button[type=submit]')
    expect(b.attributes('disabled')).toBeDefined()
    expect(b.text()).toBe('Entrando…')
  })

  it('401 muestra el mensaje en [role=alert]', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('{}', { status: 401 }))))
    const w = await setup()
    await w.findAll('input')[0].setValue('a@b.do')
    await w.findAll('input')[1].setValue('x')
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(w.get('[role=alert]').text()).toContain('Correo o contraseña incorrectos. Revísalos e intenta de nuevo.')
    expect(w.get('button[type=submit]').text()).toBe('Entrar')
  })

  it('aviso de modo demo visible con el flag', async () => {
    vi.stubEnv('VITE_DEMO_LOGIN', '1')
    const w = await setup()
    expect(w.text()).toContain('Modo demo: no hay conexión con la api. Nada de lo que ves es real.')
  })
})
