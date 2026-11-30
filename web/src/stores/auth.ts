import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import * as api from '../api'

export const useAuth = defineStore('auth', () => {
  // shortcut: sesión solo en memoria (recargar = salir), persistirla (sessionStorage) cuando haga falta; #5 usa Bearer, no cookie
  const session = ref<api.Session | null>(null)
  const isLoggedIn = computed(() => session.value !== null)

  async function login(email: string, password: string) {
    session.value = await api.login(email, password)
  }

  async function logout() {
    const token = session.value?.token
    try { if (token) await api.logout(token) } catch { /* best-effort: la sesión local se borra igual */ }
    session.value = null
  }

  return { session, isLoggedIn, login, logout }
})
