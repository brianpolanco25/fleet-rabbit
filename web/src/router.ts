import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router'
import type { SideNavItem } from './components/types'
import { useAuth } from './stores/auth'
import LoginView from './views/LoginView.vue'
import AppLayout from './views/AppLayout.vue'
import ModuleView from './views/ModuleView.vue'

export const MODULES: SideNavItem[] = [
  { id: 'mapa', label: 'Mapa en vivo', icon: 'map', href: '/mapa' },
  { id: 'vehiculos', label: 'Vehículos', icon: 'truck', href: '/vehiculos' },
  { id: 'remolques', label: 'Remolques', icon: 'trailer', href: '/remolques' },
  { id: 'conductores', label: 'Conductores', icon: 'driver', href: '/conductores' },
  { id: 'rutas', label: 'Rutas', icon: 'route', href: '/rutas' },
  { id: 'geocercas', label: 'Geocercas', icon: 'geofence', href: '/geocercas' },
  { id: 'alertas', label: 'Alertas', icon: 'alert', href: '/alertas' },
  { id: 'mantenimiento', label: 'Mantenimiento', icon: 'wrench', href: '/mantenimiento' },
]

export const routes: RouteRecordRaw[] = [
  { path: '/login', component: LoginView, meta: { public: true } },
  {
    path: '/',
    component: AppLayout,
    redirect: '/mapa',
    children: [{ path: `:module(${MODULES.map((m) => m.id).join('|')})`, component: ModuleView }],
  },
  { path: '/:rest(.*)*', redirect: '/mapa' },
]

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({ history, routes })
  router.beforeEach((to) => {
    const { isLoggedIn } = useAuth()
    if (!isLoggedIn && !to.meta.public) return { path: '/login', query: { redirect: to.fullPath } }
    if (isLoggedIn && to.path === '/login') return '/mapa'
  })
  return router
}
