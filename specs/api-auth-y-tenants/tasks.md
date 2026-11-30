# Tasks — api-auth-y-tenants

- [x] T1 (R11, R14, R15): `services/migrations/00002_auth.sql` tal cual `design.md`.
- [x] T2 (R16): `go get golang.org/x/crypto` en `services/` (actualiza `go.mod`/`go.sum`);
  en `docs/conventions.md` § Go añadir `golang.org/x/crypto` a dependencias aprobadas
  y `users`, `sessions` → api a dueños.
- [x] T3 (R3, R4, R12, R14): `services/internal/api/store.go`: tipos, interfaz `Store`,
  `pgStore` con las queries de `design.md` y `withTenant`.
- [x] T4 (R2–R10, R12, R13, R16–R20): `services/internal/api/api.go`: `Server`, rutas,
  middleware `auth`, handlers, `loginLimiter`, `clientIP`, `writeError` con los
  códigos y mensajes exactos del contrato.
- [x] T5 (R1): `services/cmd/api/main.go` según `design.md`.
- [x] T6 (R2–R10, R12, R13, R16–R20): `services/internal/api/api_test.go` con
  `httptest` y un `fakeStore` en memoria (hashes con `bcrypt.MinCost`; `fakeStore.Device`
  filtra por tenant). Un test por caso, como mínimo:
  - login correcto → 200, token de 43 chars, `user.role` y `user.tenant`; el fake
    guardó `sha256(token)`, no el token (R2, R3);
  - correo con mayúsculas y espacios inicia sesión (R4);
  - contraseña inválida y correo inexistente → 401 `credenciales_invalidas` con cuerpo
    idéntico (R5);
  - JSON roto, campo vacío y cuerpo > 4 KiB → 400 `solicitud_invalida` (R6);
  - `/me` sin cabecera y con token desconocido → 401 `sesion_invalida` (R7);
  - token vencido (avanzar `Server.now` 12 h + 1 s) → 401 `sesion_vencida` y la sesión
    ya no está en el fake (R8);
  - logout → 204 y el mismo token luego da 401 `sesion_invalida` (R9);
  - `/me` devuelve el mismo `user` que el login (R10);
  - acceso cruzado: usuario del tenant A pide equipo del tenant B → 404
    `no_encontrado`; equipo propio → 200; id inexistente → 404 con cuerpo idéntico (R12, R13);
  - 10 fallos desde una IP → el 11.º login (aun con contraseña correcta) da 429
    `demasiados_intentos` con `Retry-After`; otra IP no se ve afectada; tras 15 min
    vuelve a aceptar (R17);
  - `clientIP` con `X-Forwarded-For: 1.1.1.1, 2.2.2.2` → `2.2.2.2`; sin cabecera usa
    el host de `RemoteAddr` (R18);
  - error genérico del store → 500 `error_interno` sin el texto del error en el cuerpo (R20);
  - todos los errores con `Content-Type: application/json` y `{code, message}` (R19);
  - ninguna respuesta contiene `password_hash` ni el hash (R16).
- [x] T7 (R11, R14, R15): `services/internal/api/store_integration_test.go`
  (`//go:build integration`, lee `TEST_DATABASE_URL`, BD ya migrada): siembra dos
  tenants con un equipo cada uno; `Device(A, idB)` → `ErrNotFound`; dentro de
  `withTenant(A)` un `SELECT id FROM gps_devices` sin `WHERE` solo devuelve el de A
  (prueba RLS); con `SET LOCAL ROLE fleet_api` sin `app.tenant_id` la query falla;
  como `fleet_rabbit` se ven ambos (ingest intacto); insertar `role='jefe'` o correo
  con mayúsculas falla por CHECK; ciclo `CreateSession`/`Session`/`DeleteSession`.
  Verificación manual (va en `progress/impl_api-auth-y-tenants.md`), con el stack arriba:
  `docker run --rm -u $(id -u):$(id -g) -e HOME=/tmp -e GOMODCACHE=/c/gomod -e GOCACHE=/c/gobuild -v $PWD/.cache:/c -v $PWD/services:/src -w /src --network fleet-rabbit_default -e TEST_DATABASE_URL=postgres://fleet_rabbit:$POSTGRES_PASSWORD@postgres:5432/fleet_rabbit golang:1.26-alpine go test -tags integration ./internal/api/...`
  y `./init.sh smoke` sigue verde (R15).
- [x] T8 (R1): bloque `api` en `deploy/compose.yml` según `design.md`.
- [x] T9: entrada en `progress/deploy_queue.md`:
  `- [ ] #5 api-auth-y-tenants — en Dokploy, enrutar el dominio de la app con prefijo /api al servicio api puerto 8080 (HTTPS por Traefik, sin puerto publicado); sembrar el primer usuario admin con el SQL de specs/api-auth-y-tenants/design.md § Alta de usuarios (CREATE EXTENSION pgcrypto). La migración 00002 la aplica migrate.`

Gate: `./init.sh feature 5 --test ./internal/api/...`
