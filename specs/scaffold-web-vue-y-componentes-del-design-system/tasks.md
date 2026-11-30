# Tasks — scaffold-web-vue-y-componentes-del-design-system

- [x] T1 (R1, R2, R4, R7, R21): `web/package.json`, `index.html`, `vite.config.ts`,
  `tsconfig.json`, `env.d.ts`, `.env.example`, `src/main.ts`, `src/App.vue`,
  `src/styles.css`; `pnpm -C web install` (genera `pnpm-lock.yaml`).
- [x] T2 (R6): `src/theme.ts` y su uso en `main.ts`.
- [x] T3 (R8–R11): `components/types.ts`, `components/icons.ts` (copiando `ICONS` de
  `bundle.js` con `stroke-width`), `Icon.vue` + `Icon.test.ts`.
- [x] T4 (R12, R13): `Button.vue`, `StatusBadge.vue` + tests.
- [x] T5 (R14–R17): `SideNav.vue` + test.
- [x] T6 (R18, R19, R19a): `TextField.vue`, `Select.vue` + tests.
- [x] T7 (R5, R11): `src/tokens.test.ts`.
- [x] T8 (R20, R22–R25, R30, R31): `src/api.ts`, `src/stores/auth.ts` +
  `stores/auth.test.ts`.
- [x] T9 (R28, R29): `src/router.ts` + `router.test.ts`; `AppLayout.vue`, `ModuleView.vue`.
- [x] T10 (R23–R27, R31, R31a): `LoginView.vue` + `views/LoginView.test.ts`.
- [x] T11 (R3): gate en verde.

Gate: `./init.sh feature 8`

Para iterar en un archivo: `./init.sh feature 8 --test src/components/SideNav.test.ts`.

## Verificación manual (humano / implementer, sin capturas)

Documentar en `progress/impl_scaffold-web-vue-y-componentes-del-design-system.md`
qué se comprobó:

1. `pnpm -C web install && VITE_DEMO_LOGIN=1 pnpm -C web dev` → abrir
   `http://localhost:5173`:
   - redirige a `/login?redirect=/mapa`; se ve el aviso «Modo demo…».
   - «Entrar» con campos vacíos muestra «Escribe tu correo.»; con `a@b.do` / `x` entra a
     `/mapa` con la navegación de 8 módulos, «Mapa en vivo» activo y el aviso demo.
   - clic en «Vehículos» → URL `/vehiculos`, ítem activo cambia; «Tema oscuro» cambia
     `document.documentElement.dataset.theme` a `dark` y sobrevive a recargar.
   - DevTools: `getComputedStyle(document.body).fontFamily` empieza por `"IBM Plex Sans"`.
   - «Cerrar sesión» vuelve a `/login`.
2. `pnpm -C web dev` (sin flag, sin api) → «Entrar» con datos muestra «No pudimos
   conectar con el servidor. Revisa que la api esté corriendo e intenta de nuevo.»
3. `pnpm -C web build && ! grep -r "Modo demo" web/dist` (R31: el modo demo no está en
   producción).
4. Cuando exista la api (#5): `API_URL=http://localhost:8080 pnpm -C web dev` y login
   real (verificación pendiente, fuera de esta feature).
