# Review — feature 8
**Veredicto:** APPROVED

Gate `./init.sh feature 8`: verde (vue-tsc, 10 archivos, 43 tests). `pnpm -C web build` + `grep -r "Modo demo" web/dist`: sin resultados; `web/dist` borrado.

## Trazabilidad
- R1–R3: [x] package.json, lockfile, gate verde
- R4, R7: [x] main.ts importa CSS de design/; styles.css usa var(--font-sans/--surface-100/--ink); email con `fl-data`
- R5, R11: [x] `tokens.test.ts`
- R6: [x] `theme.ts` (sin test; admitido por spec, manual pendiente del humano, tasks.md)
- R8–R10: [x] Icon.test.ts · R12: Button.test.ts · R13: StatusBadge.test.ts · R14–R17: SideNav.test.ts · R18–R19a: TextField/Select.test.ts
- R20, R22–R25, R30, R31: [x] stores/auth.test.ts · R23, R26, R27: LoginView.test.ts · R28: router.test.ts
- R21: [x] vite.config.ts proxy (verificación con api pendiente, fuera de alcance)
- R29: [x] AppLayout.vue + MODULES (UI sin lógica)
- R31 prod: [x] verificado con build y grep
- R32, R33: [x]

## Tasks
T1–T11 `[x]`.

## Desviaciones evaluadas
- TypeScript ~5.9 (vue-tsc incompatible con TS 7): justa.
- `DEMO_NOTICE` tras `import.meta.env.DEV`: justa, necesaria para R31 (comprobado).
- `redirect: '/mapa'` en `/`: justa, bug real de ruteo.
- `inheritAttrs:false` en TextField: justa, para pasar autocomplete al input.

## Checkpoints
- C1: [x] · C2: [x] · C3: [x] · C4: [x] · C5: [x] · C6: [x]
- C7: [x] solo web/, .gitignore, specs/progress de la feature
- C8: [x] sin secretos; `.env*.local` ignorado
- C9: n/a · C10–C12: n/a
- C13: n/a (sin listas ni mapa)
- C14: [x] solo variables existentes en tokens.css, clases `fl-*` de bundle.css, estado con texto+ícono (error y aviso demo con ícono alert), datos en `fl-data`, español con tuteo, sin emoji, `accent` no usado
- C15: n/a

## Seguridad web
- Sin `v-html`; sin token en localStorage (solo la clave de tema; sesión en memoria con `shortcut:` declarado).
- `?redirect=` solo rutas internas (anti open redirect).
- Contrato login: `{email,password}`, Bearer en logout, `user` con id y tenant, errores `{code,message}` leídos vía `message`.

## Cambios requeridos
Ninguno. Nota no bloqueante: #5 prometió CSP en web; no está en los requisitos de #8, queda para deploy/web.
