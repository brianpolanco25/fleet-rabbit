# Design — scaffold-web-vue-y-componentes-del-design-system

SPA mínima: login + layout con `SideNav` y una vista de módulo vacía. Seis componentes
del sistema de diseño portados 1:1 desde `design/design-system/components/bundle.js`
(misma estructura DOM, mismas clases `fl-*`), sin CSS propio de componentes: los
estilos vienen de `bundle.css` importado desde `design/`.

`web/` no existe; el grafo (`graphify-out/`) no tiene nada de web. Todos los archivos
son nuevos.

## Archivos a tocar

```
web/package.json               (nuevo) scripts dev/build/typecheck/test
web/pnpm-lock.yaml             (nuevo, generado)
web/index.html                 (nuevo) <html lang="es-DO">, título «fleet-rabbit», #app
web/vite.config.ts             (nuevo) plugin vue, proxy /api, fs.allow, bloque test
web/tsconfig.json              (nuevo) extiende @vue/tsconfig/tsconfig.dom.json
web/env.d.ts                   (nuevo) /// vite/client + ImportMetaEnv.VITE_DEMO_LOGIN
web/.env.example               (nuevo) API_URL=http://localhost:8080 · VITE_DEMO_LOGIN=
web/src/main.ts                (nuevo) importa CSS de design/, tema inicial, pinia, router
web/src/App.vue                (nuevo) <RouterView />
web/src/styles.css             (nuevo) body + layout de app (clases app-*), solo var(--…)
web/src/theme.ts               (nuevo) initialTheme(), toggleTheme()
web/src/api.ts                 (nuevo) cliente HTTP único
web/src/stores/auth.ts         (nuevo) store Pinia de sesión
web/src/router.ts              (nuevo) rutas + guard
web/src/views/LoginView.vue    (nuevo)
web/src/views/AppLayout.vue    (nuevo) SideNav + aviso demo + <RouterView/>
web/src/views/ModuleView.vue   (nuevo) título del módulo + «Esta sección todavía no está lista.»
web/src/components/types.ts    (nuevo) UnitStatus, IconName, SideNavItem, SelectOption (copiados de index.d.ts)
web/src/components/icons.ts    (nuevo) ICONS + ICON_NAMES + STATUS_LABELS
web/src/components/{Icon,Button,StatusBadge,SideNav,TextField,Select}.vue (nuevos)
web/src/components/{Icon,Button,StatusBadge,SideNav,TextField,Select}.test.ts (nuevos)
web/src/tokens.test.ts         (nuevo) R5, R11
web/src/stores/auth.test.ts    (nuevo)
web/src/views/LoginView.test.ts (nuevo)
web/src/router.test.ts         (nuevo)
```

`.gitignore` (raíz): añadir `web/.env*.local` (ya ignora `web/node_modules` y `web/dist`).

## Dependencias (versiones estables al instalar, fijadas por el lockfile)

- runtime: `vue`, `vue-router`, `pinia`.
- dev: `vite`, `@vitejs/plugin-vue`, `typescript`, `vue-tsc`, `@vue/tsconfig`,
  `@types/node`, `vitest`, `@vue/test-utils`, `jsdom`.
- Nada más (sin UI kit, sin axios, sin librería de íconos). Si pnpm 11 pide aprobar
  scripts de build (esbuild), aprobar solo `esbuild` (`pnpm approve-builds`).

## Configuración

- `vite.config.ts`:
  - `server.proxy['/api'] = { target: process.env.API_URL ?? 'http://localhost:8080', changeOrigin: true }` (R21).
  - `server.fs.allow: ['..']` — `main.ts` importa CSS de `../design/`, fuera de la raíz
    de Vite; sin esto el dev server lo bloquea (R4).
  - `test: { environment: 'jsdom' }`; `tokens.test.ts` usa `// @vitest-environment node`.
- `tsconfig.json`: `include: ["env.d.ts", "src/**/*", "vite.config.ts"]`,
  `compilerOptions.types: ["vite/client", "node"]`, `noEmit`. Un solo tsconfig.
- `main.ts`:
  ```ts
  import '../../design/design-system/tokens.css'
  import '../../design/design-system/components/bundle.css'
  import './styles.css'
  document.documentElement.dataset.theme = initialTheme()
  createApp(App).use(createPinia()).use(router).mount('#app')
  ```
  `tokens.css` ya trae el `@import` de Google Fonts (Plex Sans 400/500/600, Plex Mono
  500): no se repite en `index.html`.
- `styles.css`: `body { margin:0; font-family: var(--font-sans); background:
  var(--surface-100); color: var(--ink) }` y las clases `app-*` del layout y el login.
  Solo `var(--…)` y unidades; nada de color literal (R5).

## Tema (R6) — `theme.ts`

```ts
export type Theme = 'light' | 'dark'
export function initialTheme(): Theme   // localStorage 'fleet-rabbit.theme' → matchMedia → 'light'
export function toggleTheme(): Theme    // alterna html[data-theme] y lo guarda
```
`localStorage` envuelto en try/catch (modo privado). Sin store: es estado del DOM.

## Componentes

Props en Vue = props de `index.d.ts`, con estos cambios idiomáticos (nombrados, no más):

| Componente | Props | Diferencia con index.d.ts |
|---|---|---|
| `Icon` | `name: IconName, size=20, strokeWidth=1.5, label?` | `className` → `class` (fallthrough) en todos |
| `Button` | `variant='primary', size='md', icon?: IconName, disabled?, type='button'` + slot | `icon` es `IconName` (no ReactNode); `children` → slot; `onClick`/`aria-label` por fallthrough a `<button>` |
| `StatusBadge` | `status: UnitStatus, label?, size?: 'sm'\|'md'` | — |
| `SideNav` | `items, activeId?, collapsed?, productName='fleet-rabbit', onSelect?: (id)=>void` + slot `footer` | `footer` ReactNode → slot; `onSelect` declarado como prop función para saber si hay listener (se usa con `@select`) |
| `TextField` | `label, placeholder?, hint?, error?, required?, disabled?, mono?, suffix?, icon?, type='text', inputmode?, id?` + `defineModel<string>()` | `value`+`onChange` → `v-model`; `defaultValue` fuera (no hay inputs no controlados en Vue) |
| `Select` | `label, options, placeholder?, hint?, error?, required?, disabled?, id?` + `defineModel<string>()` | igual que TextField |

- `icons.ts`: el objeto `ICONS` de `bundle.js` (línea 144) copiado tal cual, cambiando
  la clave `strokeWidth` por `'stroke-width'` (Vue pasa los atributos SVG literales; con
  `strokeWidth` el atributo no tendría efecto). `ICON_NAMES = Object.keys(ICONS) as IconName[]`.
  `STATUS_LABELS` igual que en `bundle.js`.
- `Icon.vue`: `<svg v-if="ICONS[name]" class="fl-icon" …><component :is="el[0]" v-for="(el,i) in ICONS[name]" :key="i" v-bind="el[1]"/></svg>`.
- `StatusBadge.vue`: el `StatusGlyph` de `bundle.js` inline en el template (`v-if` por
  estado), glifo 8 px con `sm` y 10 px con `md`.
- `TextField`/`Select`: el `FieldShell` de `bundle.js` se repite en los dos templates
  (son ~6 líneas; un componente extra no ahorra nada). Id con `useId()` de Vue 3.5 cuando
  no llega `id`; mensaje con id `<id>-msg`.
- `SideNav`: `<a :href="it.href ?? '#'" @click="onSelect && ($event.preventDefault(), onSelect(it.id))">`.
  No conoce el router: el layout le pasa `href` reales (`/vehiculos`) y `onSelect` que
  hace `router.push`, así funcionan clic normal, clic medio y Ctrl+clic.

## Login sin api real (decisión)

La api (#5) no existe todavía y el humano quiere ver el frontend ya. Decisión:

1. **El cliente se escribe contra el contrato definitivo previsto** (R20):
   `POST /api/v1/auth/login {email,password}` → `200 {token, expires_at, user:{id,email,name,role,tenant:{id,name}}}`;
   errores con cuerpo `{"code":"…","message":"…"}` en español (contrato fijado en
   `specs/api-auth-y-tenants/design.md`), 401 credenciales, 429 rate limit. `POST /api/v1/auth/logout` con Bearer. Si #5 fija otra forma, se
   cambia solo `api.ts` y el tipo `Session`.
2. **Modo demo explícito, solo en dev** (R31): `VITE_DEMO_LOGIN=1 pnpm -C web dev`.
   La condición `import.meta.env.DEV && import.meta.env.VITE_DEMO_LOGIN === '1'` se
   evalúa dentro de `login()` (no al cargar el módulo, para que `vi.stubEnv` funcione en
   tests). `import.meta.env.DEV` es `false` en `vite build`, así que el código muerto
   desaparece del bundle; la verificación es `grep -r "Modo demo" web/dist` vacío.
   El aviso se ve siempre en el login y en el layout: nadie confunde la demo con datos.
3. Sin el flag y sin api, el login muestra el error de conexión de R25: honesto.

Descartado:
- Mock del endpoint en el dev server de Vite (`configureServer`) o MSW: es inventar un
  backend; el modo demo hace lo mismo con 10 líneas y sin dependencia.
- Login «deshabilitado» con TODO: el humano no podría ver el layout.
- Usuario/contraseña de prueba fijos: no aportan nada frente a «cualquiera no vacío» y
  parecerían credenciales reales.

## `api.ts`

```ts
export interface User { id: number; email: string; name: string; role: 'admin' | 'despacho' | 'solo_lectura'; tenant: { id: number; name: string } }
export interface Session { token: string; expires_at: string; user: User }
export class ApiError extends Error { constructor(public status: number, message: string) }
export async function request<T>(path: string, init?: { method?: string; body?: unknown; token?: string }): Promise<T>
export function login(email: string, password: string): Promise<Session>
export function logout(token: string): Promise<void>
export function isDemo(): boolean
```

- `request` arma `fetch('/api' + path, …)` con `Content-Type: application/json` y
  `Authorization: Bearer` si hay token. Mapeo de errores a `ApiError.message`:
  `fetch` lanza o `status >= 500` → mensaje R25; 401 → R23; 429 → R24; otro no-2xx →
  `body.message` si es string, si no «Algo salió mal (HTTP <n>). Intenta de nuevo.».
  Las vistas muestran `err.message` tal cual.
- `login` en demo devuelve `{ token: 'demo', expires_at: <ahora + 8 h>, user: { id: 0, name: 'Usuario demo', email, role: 'admin', tenant: { id: 0, name: 'Demo' } } }`.
- `logout` en demo no llama a la red.

## `stores/auth.ts` (Pinia, setup store)

```ts
session: Ref<Session | null>
isLoggedIn: ComputedRef<boolean>
login(email, password): Promise<void>   // lanza ApiError; no guarda nada si falla
logout(): Promise<void>                 // api.logout en try/catch, luego session = null
```
Sesión solo en memoria: recargar la página cierra la sesión.
`// shortcut: sesión solo en memoria (recargar = salir), persistirla (sessionStorage) cuando haga falta; #5 usa Bearer, no cookie`.

## `router.ts`

```ts
export const MODULES: SideNavItem[]  // id, label, icon, href en el orden fijo de R29
export const routes: RouteRecordRaw[]
export function createAppRouter(history = createWebHistory()): Router
```
- `/login` (meta `public`), `/` → `AppLayout` con hijos `/:module(mapa|vehiculos|remolques|conductores|rutas|geocercas|alertas|mantenimiento)` → `ModuleView`; `/` y cualquier otra ruta → redirect `/mapa`.
- Íconos de módulo: mapa `map`, vehiculos `truck`, remolques `trailer`, conductores
  `driver`, rutas `route`, geocercas `geofence`, alertas `alert`, mantenimiento `wrench`.
- `beforeEach` (R28): sin sesión y ruta no `public` → `{ path: '/login', query: { redirect: to.fullPath } }`;
  con sesión y `/login` → `/mapa`.
- `createAppRouter(createMemoryHistory())` en los tests.
- `redirect` solo se sigue si empieza por `/` y no por `//` (evita open redirect).

## Pantallas

Paleta y tipografía no se eligen: las fija el sistema de diseño (neutros + `brand`,
Plex). Lo único propio es la composición, y se mantiene sobria porque es una
herramienta de turno completo.

**Login** (`LoginView.vue`), fondo `surface-100`, panel `surface-000` de 360 px con
borde 1 px `border` y `radius-lg`, alineado a la izquierda dentro de una columna
centrada:

```
┌──────────────────────────────┐
│ ■ fleet-rabbit               │  marca: cuadro brand 24px + Plex Sans 600 (igual que SideNav)
│                              │
│ Entra a tu cuenta            │  heading-2
│ [aviso modo demo, si aplica] │
│ Correo        [___________]  │  TextField type=email inputmode=email
│ Contraseña    [___________]  │  TextField type=password
│ [error de api, si hay]       │  span role="alert" con Icon alert + texto
│ [        Entrar          ]   │  Button primary, ancho completo, type=submit
└──────────────────────────────┘
```
`<form novalidate @submit.prevent>`; errores de campo vía prop `error` de TextField
(R26), error de api en un `role="alert"` (R23–R25). `autocomplete="username"` /
`"current-password"`. A 375 px el panel ocupa el ancho con 16 px de margen.

**Layout** (`AppLayout.vue`): grid `auto 1fr`, alto `100dvh`. `SideNav` expandida con
`MODULES`, `activeId` = `route.params.module`, `onSelect` → `router.push`. Pie (slot):
correo en `fl-data` `ink-muted`, `Button ghost sm` de tema («Tema oscuro»/«Tema claro»)
y `Button ghost sm icon="close"` «Cerrar sesión». Aviso demo arriba del contenido:
banda `surface-200`, `Icon alert` + texto (no es un estado de unidad: no usa `status-*`
ni `accent`).

**Módulo** (`ModuleView.vue`): `h1.heading-1` con el label del módulo y un `p.body
fl-muted` «Esta sección todavía no está lista.»

Textos: R23–R27, R29–R31 son el copy completo. Sin emoji, sin mayúsculas sostenidas.

## Tests (R32, R33)

| Archivo | Aserciones clave |
|---|---|
| `Icon.test.ts` | `svg.fl-icon` con `width=20`, hijos de `truck` (rect + path + 2 circle); `aria-hidden` sin label; `role=img` + `aria-label` con label; nombre desconocido → `wrapper.html()===''` (R8–R10) |
| `Button.test.ts` | clases `fl-btn fl-btn--primary fl-btn--md`, `type=button`, texto en span; `icon="plus"` → `.fl-btn__icon svg.fl-icon[width=16]`; `disabled`; `click` se emite (R12) |
| `StatusBadge.test.ts` | por cada estado: `.fl-badge`, texto por defecto, `svg.fl-glyph--<s>` y su forma (`circle`, 2 `rect`, `circle` + `fl-glyph--stroke`, `path`, 1 `rect`); `label` reemplaza el texto; `sm` → `fl-badge--sm` y glifo 8 (R13) |
| `SideNav.test.ts` | `nav.fl-nav[aria-label]`, «fleet-rabbit»; activo con `is-active` + `aria-current=page` + label; `count` alert → `is-alert` + `aria-label="3 alertas"`; collapsed → `is-collapsed`, sin `.fl-nav__label`, `title`; clic con onSelect → llamado con id y `defaultPrevented` (R14–R17) |
| `TextField.test.ts` | `label[for]` = `input#id`; `required` → `.fl-field__req`; `hint`; `error` → `.has-error`, `.fl-field__msg--error` con texto + `svg.fl-icon`, `aria-invalid=true`, `aria-describedby=<id>-msg`; `mono` → `input.fl-data`; `suffix`; escribir emite `update:modelValue` (R18, R19a) |
| `Select.test.ts` | `.fl-select`, placeholder `option[value=""][disabled]`, opciones; `setValue` emite `update:modelValue`; `error` igual que TextField (R19, R19a) |
| `tokens.test.ts` | recorre `src/` (sin `*.test.ts`) con `fs.readdirSync(…, {recursive:true})` y falla con la ruta y la línea si encuentra `/#[0-9a-f]{3,8}\b\|rgba?\(\|hsl/i`; `ICON_NAMES` ordenado === nombres de `design/design-system/assets/Icons/*.svg` (R5, R11) |
| `stores/auth.test.ts` | `fetch` simulado: llamada con método/URL/cuerpo de R20; 200 guarda sesión; 401/429/500/`fetch` rechazado/400 con `{error}` → mensajes exactos y sesión `null`; logout manda Bearer y limpia aunque falle; `vi.stubEnv('VITE_DEMO_LOGIN','1')` → sesión demo sin llamar a `fetch` (R20, R22–R25, R30, R31) |
| `views/LoginView.test.ts` | enviar vacío → «Escribe tu correo.» y `fetch` no llamado; promesa pendiente → botón `disabled` con «Entrando…»; 401 → texto R23 en `[role=alert]` (R26, R27, R23) |
| `router.test.ts` | memory history: sin sesión `/vehiculos` → `/login?redirect=/vehiculos`; con sesión `/login` → `/mapa`; `/` → `/mapa`; `redirect=//evil.com` no se sigue (R28) |

## Errores

Todo error visible sale de `ApiError.message` (R23–R25) o de la validación local (R26).
Ningún error se traga en silencio salvo el logout, que es best-effort a propósito.

## Riesgos

- El build de producción necesita `design/` en el contexto de Docker (importa CSS de
  `../design`). Lo resuelve la feature de despliegue del front; anotado aquí.
- El contrato de login es una previsión: si #5 lo cambia, se toca `api.ts` y su test.

## Descartado (YAGNI)

- Copiar `tokens.css`/`bundle.css` a `web/` (dos fuentes de verdad).
- Portar VehicleMarker, ClusterMarker, FleetTable, RoutePanel, VehicleForm, MapLayers:
  no están en el acceptance; los estilos ya llegan con `bundle.css`.
- MapLibre, Valkey/WebSocket, datos reales en los módulos: features posteriores.
- Guardar la preferencia de `SideNav` colapsada por usuario y colapsarla en el mapa.
- Persistir la sesión en `localStorage`/`sessionStorage` (ver shortcut).
- Página de catálogo de componentes (`/componentes`): los tests cubren el contrato.
- ESLint/Prettier, i18n, PWA, Tailwind.
