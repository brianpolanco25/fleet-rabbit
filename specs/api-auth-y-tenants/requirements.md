# Requirements — api-auth-y-tenants (feature 5, backend)

Contrato HTTP exacto (rutas, cuerpos, códigos, mensajes): `design.md` § Contrato HTTP.

## Servicio

- R1: El sistema DEBE tener un servicio `api` (`services/cmd/api`) que sirve HTTP con
  `net/http` estándar en `:8080`, termina limpio con SIGTERM (`http.Server.Shutdown`)
  y sale con código ≠ 0 si Postgres no responde al arrancar.

## Login, sesión, logout

- R2: CUANDO un usuario envía correo y contraseña correctos a `POST /api/v1/auth/login`,
  el sistema DEBE responder 200 con un token opaco (32 bytes de `crypto/rand` en
  base64url sin relleno, 43 caracteres), su `expires_at` (ahora + 12 h) y los datos
  del usuario (id, correo, nombre, rol, tenant).
- R3: El sistema DEBE guardar de la sesión solo el SHA-256 del token, nunca el token.
- R4: El correo DEBE compararse sin distinguir mayúsculas ni espacios alrededor
  (se normaliza con `strings.TrimSpace` + `strings.ToLower` antes de buscar).
- R5: SI la contraseña no coincide o el correo no existe, ENTONCES el sistema DEBE
  responder 401 `credenciales_invalidas` con el mismo cuerpo en ambos casos y DEBE
  ejecutar igualmente una comparación bcrypt (contra un hash señuelo) cuando el
  correo no existe.
- R6: SI el cuerpo del login no es JSON válido, le falta `email` o `password`, o pasa
  de 4 KiB, ENTONCES el sistema DEBE responder 400 `solicitud_invalida`.
- R7: SI una ruta protegida llega sin `Authorization: Bearer <token>` o con un token
  que no existe, ENTONCES el sistema DEBE responder 401 `sesion_invalida`.
- R8: SI el token existe pero su `expires_at` ya pasó, ENTONCES el sistema DEBE
  responder 401 `sesion_vencida` y borrar esa sesión.
- R9: CUANDO un usuario autenticado llama `POST /api/v1/auth/logout`, el sistema DEBE
  borrar su sesión y responder 204; un uso posterior del mismo token DEBE dar 401
  `sesion_invalida`.
- R10: CUANDO un usuario autenticado llama `GET /api/v1/me`, el sistema DEBE
  responder 200 con el mismo objeto `user` que devuelve el login.

## Usuarios, tenants y roles

- R11: El sistema DEBE guardar cada usuario con exactamente un `tenant_id`
  (NOT NULL, FK a `tenants`), un `role` restringido por CHECK a `admin`, `despacho`
  o `solo_lectura`, y un correo único guardado en minúsculas (CHECK `email = lower(email)`).

## Aislamiento por tenant

- R12: El sistema DEBE tomar el `tenant_id` de toda query de negocio únicamente de la
  sesión autenticada (nunca de la URL, el cuerpo ni cabeceras) y filtrar por él en
  el `WHERE`.
- R13: SI un usuario pide `GET /api/v1/devices/{id}` de un equipo de otro tenant,
  ENTONCES el sistema DEBE responder 404 `no_encontrado`, idéntico al de un id
  inexistente.
- R14: El sistema DEBE ejecutar las queries de negocio en una transacción con
  `SET LOCAL ROLE fleet_api` y `app.tenant_id` = tenant de la sesión, y Postgres DEBE
  tener RLS activo en `tenants` y `gps_devices` con políticas que solo dejan ver
  filas de `current_setting('app.tenant_id')`; SI `app.tenant_id` no está fijado,
  ENTONCES la query DEBE fallar (no devolver filas de nadie).
- R15: El dueño de las tablas (`fleet_rabbit`, usado por `ingest`) NO DEBE quedar
  afectado por RLS: `ingest` sigue resolviendo IMEIs de cualquier tenant.

## Contraseñas, rate limit y errores

- R16: El sistema DEBE verificar contraseñas con bcrypt (`$2a$`/`$2b$`, coste 12 en
  los hashes que se siembran) y NUNCA devolver ni loguear el hash ni la contraseña.
- R17: SI una misma IP de cliente acumula 10 logins fallidos en una ventana de
  15 min, ENTONCES el sistema DEBE responder 429 `demasiados_intentos` con cabecera
  `Retry-After` (segundos hasta que se abra la ventana) a todo login de esa IP, sin
  comprobar la contraseña, hasta que venza la ventana.
- R18: El sistema DEBE tomar la IP de cliente del último valor de `X-Forwarded-For`
  (el que añade Traefik) y, si no hay, del host de `RemoteAddr`.
- R19: Toda respuesta de error de los handlers del `api` DEBE ser JSON
  `{"code": "...", "message": "..."}` con `Content-Type: application/json`, donde
  `message` está en español con tuteo y dice qué pasó y qué hacer.
- R20: SI ocurre un error interno, ENTONCES el sistema DEBE responder 500
  `error_interno` sin detalles internos y loguearlo una sola vez con `slog`.

## Cobertura de `acceptance`

| acceptance | R |
|---|---|
| Servicio api, login, sesión por token, logout | R1, R2, R3, R4, R7, R9, R10 |
| Usuarios con tenant; roles admin/despacho/solo_lectura | R11, R10 |
| Queries filtran por tenant + RLS | R12, R13, R14, R15 |
| argon2id/bcrypt, rate limit, errores en español | R16, R17, R18, R19, R20, R5, R6 |
| go test: login ok, contraseña inválida, token vencido, cruce de tenants | R2, R5, R8, R13 (tests en `tasks.md`) |
