# impl — scaffold-web-vue-y-componentes-del-design-system (feature 8, web)

Gate: `./init.sh feature 8` -> VERDE (vue-tsc + vitest, 10 archivos, 43 tests).

## Archivos
- `.gitignore` (línea `web/.env*.local`)
- `specs/scaffold-web-vue-y-componentes-del-design-system/tasks.md` (T1–T11 `[x]`)
- `progress/current.md` (línea de feature en curso)
- `web/`: package.json, pnpm-lock.yaml, index.html, vite.config.ts, tsconfig.json, env.d.ts, .env.example
- `web/src/`: main.ts, App.vue, styles.css, theme.ts, api.ts, router.ts, router.test.ts, tokens.test.ts
- `web/src/stores/`: auth.ts, auth.test.ts
- `web/src/views/`: LoginView.vue, LoginView.test.ts, AppLayout.vue, ModuleView.vue
- `web/src/components/`: types.ts, icons.ts, {Icon,Button,StatusBadge,SideNav,TextField,Select}.vue y .test.ts

## Mapa R -> verificación
- R1–R3: package.json/lockfile; gate verde.
- R4, R7: main.ts importa CSS de `../../design/`; verificado que el dev server sirve ambos CSS (200 vía /@fs) y body usa var(--font-sans) en styles.css.
- R5, R11: tokens.test.ts.
- R6: theme.ts (sin test unitario propio; el spec no lo pide). Verificación manual del navegador NO hecha (sin capturas/DevTools).
- R8–R10: Icon.test.ts · R12: Button.test.ts · R13: StatusBadge.test.ts · R14–R17: SideNav.test.ts · R18, R19, R19a: TextField/Select.test.ts
- R20, R22–R25, R30, R31: stores/auth.test.ts · R26, R27, R23, aviso demo: LoginView.test.ts · R28: router.test.ts
- R21: vite.config.ts proxy (no probado con api).
- R29: AppLayout.vue + MODULES (sin test; cubierto por tipos/router).
- R31 prod: `pnpm build` y `grep -r "Modo demo" dist` sin resultados (dist borrado después). Dev: servidor arrancó con VITE_DEMO_LOGIN=1 en puerto 5199 y sirvió index, main.ts y vistas.

## Desviaciones / atajos
- TypeScript fijado en `~5.9`: vue-tsc 3.3 no funciona con TypeScript 7 (ERR_PACKAGE_PATH_NOT_EXPORTED).
- Texto del aviso demo vive en `DEMO_NOTICE` (api.ts) tras `import.meta.env.DEV`; con el texto en el template quedaba en el bundle de producción y rompía R31.
- `router.ts`: el layout `/` lleva `redirect: '/mapa'` (sin él `/` no redirigía).
- `TextField` usa `inheritAttrs:false` y pasa attrs (autocomplete) al `<input>`.
- `// shortcut:` sesión solo en memoria (auth.ts).
- Pendiente humano: pasos 1–2 de verificación manual del tasks.md en navegador.
- Puerto 5173 estaba ocupado en el host por otro proceso; usa `--port`.

## deploy_queue
Sin entradas.
