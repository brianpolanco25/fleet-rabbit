# Requirements — scaffold-web-vue-y-componentes-del-design-system (feature 8, web)

Cobertura del `acceptance`:

| Criterio | R |
|---|---|
| web/ con Vue 3 + Vite + TS + Pinia + Vue Router, scripts typecheck y test | R1–R3 |
| tokens.css de design/ como única fuente de color, light/dark por data-theme, IBM Plex | R4–R7 |
| Icon, Button, StatusBadge, SideNav, TextField, Select portados con fl-* e index.d.ts | R8–R19 |
| Login contra api y layout con SideNav; español dominicano con tuteo | R20–R31 |
| Un test de vitest por componente que asevera clase fl-* y texto o ícono | R32 |

## Scaffold

- R1: El sistema DEBE tener `web/` con Vue 3, Vite, TypeScript, Pinia y Vue Router,
  gestionado con pnpm y con `web/pnpm-lock.yaml` en el repo.
- R2: El `web/package.json` DEBE exponer los scripts `dev` (vite), `build` (vite build),
  `typecheck` (`vue-tsc --noEmit`) y `test` (`vitest run`), y `vitest` DEBE poder
  correrse con `pnpm -C web exec vitest run [ruta]` (lo que usa `check_web` en `init.sh`).
- R3: CUANDO se corre `./init.sh feature 8` con `web/node_modules` instalado, el gate
  DEBE salir sin errores (vue-tsc y vitest en verde).

## Tokens, temas y tipografía

- R4: El sistema DEBE cargar `design/design-system/tokens.css` y
  `design/design-system/components/bundle.css` directamente desde `design/` (sin copias
  en `web/`).
- R5: SI un archivo `.vue`, `.css` o `.ts` bajo `web/src/` (excepto `*.test.ts`) contiene
  un color literal (`#rgb`, `#rrggbb`, `#rrggbbaa`, `rgb(`, `rgba(`, `hsl(`), ENTONCES
  el test `web/src/tokens.test.ts` DEBE fallar.
- R6: El sistema DEBE poner `data-theme="light"` o `data-theme="dark"` en `<html>` al
  arrancar: la preferencia guardada en `localStorage` (clave `fleet-rabbit.theme`) si
  existe; si no, `dark` cuando `prefers-color-scheme: dark`, y `light` en otro caso.
  CUANDO el usuario pulsa el botón de tema del pie de la navegación, el sistema DEBE
  alternar el valor de `data-theme` y guardarlo. El botón DEBE decir con texto el tema
  al que cambia («Tema oscuro» / «Tema claro»).
- R7: El `body` DEBE usar `var(--font-sans)` (IBM Plex Sans), fondo `var(--surface-100)`
  y color `var(--ink)`; los datos (correo en la navegación, placas, IMEI) DEBEN usar la
  clase `fl-data`/`data` (IBM Plex Mono).

## Componentes (contrato de `index.d.ts`, clases de `bundle.css`)

- R8: `Icon` DEBE renderizar un `<svg class="fl-icon">` 24×24 de trazo `currentColor`
  con los elementos del set de `bundle.js`, tamaño por defecto 20 y `stroke-width` 1.5.
- R9: MIENTRAS `Icon` no recibe `label`, DEBE llevar `aria-hidden="true"`; DONDE recibe
  `label`, DEBE llevar `role="img"` y `aria-label=<label>`.
- R10: SI `Icon` recibe un `name` que no está en el set, ENTONCES no DEBE renderizar nada.
- R11: `ICON_NAMES` DEBE contener exactamente los 24 nombres de los SVG de
  `design/design-system/assets/Icons/`.
- R12: `Button` DEBE renderizar `<button class="fl-btn fl-btn--<variant> fl-btn--<size>">`
  con `variant` por defecto `primary`, `size` por defecto `md` y `type` por defecto
  `button`; el texto (slot por defecto) va en un `<span>` y, DONDE hay `icon`, un
  `Icon` de 16 px dentro de `span.fl-btn__icon[aria-hidden]` antes del texto.
- R13: `StatusBadge` DEBE renderizar `span.fl-badge` (`fl-badge--sm` con `size="sm"`)
  con un glifo `svg.fl-glyph.fl-glyph--<status>` de forma distinta por estado (moving
  círculo lleno, idle dos barras, offline círculo hueco `fl-glyph--stroke`, alert
  triángulo, maintenance cuadrado) y el texto `label` o la etiqueta por defecto
  (En movimiento, Detenido, Sin señal, Alerta, Mantenimiento).
- R14: `SideNav` DEBE renderizar `nav.fl-nav[aria-label="Navegación principal"]` con la
  marca (`span.fl-nav__mark` + `productName`, por defecto «fleet-rabbit») y un
  `a.fl-nav__item` por ítem con su `Icon` de 20 px y `span.fl-nav__label`.
- R15: MIENTRAS un ítem es `activeId`, `SideNav` DEBE marcarlo con `is-active` y
  `aria-current="page"`; DONDE un ítem tiene `count`, DEBE mostrar `span.fl-nav__count`
  con el número, y con `countTone="alert"` la clase `is-alert` y `aria-label="<n> alertas"`.
- R16: MIENTRAS `collapsed` es true, `SideNav` DEBE tener `is-collapsed`, ocultar el
  nombre del producto y las etiquetas, y poner `title=<label>` en cada ítem.
- R17: CUANDO se hace clic en un ítem de `SideNav` y hay `onSelect`, el sistema DEBE
  evitar la navegación del enlace y llamar `onSelect(id)`.
- R18: `TextField` DEBE renderizar `div.fl-field` con `label.fl-field__label[for=id]`
  (asterisco `fl-field__req` si `required`), `div.fl-input` con el `<input>`, ícono
  opcional `fl-input__icon`, sufijo `fl-input__suffix` y `input.fl-data` con `mono`; y
  DEBE soportar `v-model` (equivalente a `value` + `onChange(value)`).
- R19: `Select` DEBE renderizar `div.fl-field` con `div.fl-input.fl-select` que contiene
  un `<select>` nativo con la opción vacía `placeholder` deshabilitada, las `options` y
  el `Icon` `chevron-down` (`fl-select__chevron`); y DEBE soportar `v-model`.
- R19a: SI `TextField` o `Select` reciben `error`, ENTONCES DEBEN añadir `has-error`,
  mostrar `span.fl-field__msg--error` con el ícono `alert` y el texto del error (en lugar
  de `hint`), y poner `aria-invalid="true"` y `aria-describedby` apuntando al mensaje.

## Login y layout

- R20: El cliente HTTP único (`web/src/api.ts`) DEBE hacer `POST /api/v1/auth/login`
  con `{"email","password"}` en JSON y esperar `200 {"token","user":{"name","email","role"}}`;
  `POST /api/v1/auth/logout` con `Authorization: Bearer <token>`. Ningún componente
  llama `fetch` directo.
- R21: En desarrollo, Vite DEBE redirigir `/api` a `API_URL` (por defecto
  `http://localhost:8080`).
- R22: CUANDO el login responde 200, el store `auth` DEBE guardar el token y el usuario
  en memoria y el router DEBE ir a la ruta pedida en `?redirect=` o a `/mapa`.
- R23: SI el login responde 401, ENTONCES la pantalla DEBE mostrar «Correo o contraseña
  incorrectos. Revísalos e intenta de nuevo.»
- R24: SI el login responde 429, ENTONCES la pantalla DEBE mostrar «Demasiados intentos.
  Espera un minuto e intenta de nuevo.»
- R25: SI la petición falla por red o responde 5xx (incluye la api apagada detrás del
  proxy), ENTONCES la pantalla DEBE mostrar «No pudimos conectar con el servidor.
  Revisa que la api esté corriendo e intenta de nuevo.»; para cualquier otro error con
  cuerpo `{"code": "…", "message": "…"}` (contrato de #5) DEBE mostrar `message`.
- R26: SI al enviar el formulario el correo o la contraseña están vacíos, ENTONCES el
  sistema NO DEBE llamar a la api y DEBE mostrar en el campo «Escribe tu correo.» /
  «Escribe tu contraseña.»
- R27: MIENTRAS el login está en curso, el botón DEBE estar deshabilitado y decir
  «Entrando…».
- R28: MIENTRAS no hay sesión, el router DEBE redirigir toda ruta distinta de `/login`
  a `/login?redirect=<ruta>`; MIENTRAS hay sesión, `/login` DEBE redirigir a `/mapa`.
- R29: MIENTRAS hay sesión, el sistema DEBE mostrar el layout con `SideNav` (orden fijo:
  Mapa en vivo, Vehículos, Remolques, Conductores, Rutas, Geocercas, Alertas,
  Mantenimiento), el ítem de la ruta actual activo y, en el pie, el correo del usuario
  (`fl-data`), el botón de tema y «Cerrar sesión». Cada módulo muestra su título y
  «Esta sección todavía no está lista.»
- R30: CUANDO el usuario pulsa «Cerrar sesión», el sistema DEBE llamar al logout (sin
  bloquear si falla), borrar la sesión del store e ir a `/login`.
- R31: DONDE `import.meta.env.DEV` es true y `VITE_DEMO_LOGIN=1`, el login DEBE aceptar
  cualquier correo y contraseña no vacíos sin llamar a la red, crear el usuario
  «Usuario demo» (rol `admin`) y mostrar en la pantalla de login y en el layout el aviso
  «Modo demo: no hay conexión con la api. Nada de lo que ves es real.»; en el build de
  producción ese modo NO DEBE existir (`grep -r "Modo demo" web/dist` sin resultados).
- R31a: Todos los textos al usuario DEBEN estar en español dominicano con tuteo, verbos
  concretos en botones («Entrar», «Cerrar sesión»), sin emoji ni mayúsculas sostenidas.

## Tests

- R32: Cada componente portado DEBE tener su `*.test.ts` de vitest junto al `.vue` que
  asevera su clase `fl-*` y el texto o ícono del estado (nunca solo color): Icon,
  Button, StatusBadge, SideNav, TextField, Select.
- R33: Con `fetch` simulado (`vi.stubGlobal`), `web/src/stores/auth.test.ts` DEBE cubrir
  R20, R22–R25, R30 y R31; `web/src/views/LoginView.test.ts` DEBE cubrir R26, R27 y que
  el mensaje de error de R23 aparece en pantalla; `web/src/router.test.ts` DEBE cubrir R28.
