# Impl — api-auth-y-tenants (#5)

## Archivos (para el commit)
Creados:
- services/migrations/00002_auth.sql
- services/internal/api/api.go
- services/internal/api/store.go
- services/internal/api/api_test.go
- services/internal/api/store_integration_test.go
- services/cmd/api/main.go
- progress/impl_api-auth-y-tenants.md

Modificados:
- services/go.mod, services/go.sum (golang.org/x/crypto v0.59.0, directa; antes indirecta v0.58.0)
- deploy/compose.yml (solo bloque `api`; la línea 5055 de traccar es de #3, NO incluir en este commit salvo `git add -p`)
- progress/deploy_queue.md (solo la línea #5; la de #3, si existe, es de #3)
- progress/current.md (línea "Feature en curso")
- docs/conventions.md (x/crypto aprobada; users/sessions → api)
- specs/api-auth-y-tenants/tasks.md (T1..T9 marcadas [x])

## Gate
`./init.sh feature 5 --test ./internal/api/...` -> VERDE (gofmt + vet + test).

## Integración contra Postgres real (stack local, `up -d --build api migrate`)
- migrate aplicó 00002 (goose v2); api arranca ("api running :8080").
- `go test -tags integration ./internal/api/...` (comando de tasks.md T7) -> ok.
- curl desde la red del compose: login con correo en mayúsculas y hash `crypt(...,gen_salt('bf',12))` de pgcrypto -> 200 con token y user.
- NO se ejecutó `./init.sh smoke` (regla dura); R15 cubierto por el test de integración (dueño ve ambos tenants).
- Datos de prueba dejados en la BD local: tenants 'A','B','E2E', equipos `it*`, usuario e2e@ejemplo.do (pw-e2e). Solo local.

## R -> test (api_test.go salvo indicación)
R2,R3 TestLoginOK · R4 TestLoginEmailNormalized · R5 TestLoginBadCredentialsIdentical · R6 TestLoginBadRequest ·
R7 TestMeInvalidSession · R8 TestExpiredSession · R9,R10 TestLogoutAndMe · R12,R13 TestTenantIsolation ·
R17 TestRateLimit · R18 TestClientIP · R19 wantErr en todos los errores · R20 TestInternalError · R16 TestNoHashLeak ·
R11,R14,R15 TestStoreIntegration · R1 verificación manual (arranque en stack + migrate) ; Ping/exit≠0 por código en cmd/api/main.go (no probado apagando Postgres).

## Atajos
- `shortcut:` loginLimiter en memoria por réplica (en api.go), mover a Valkey cuando haya >1 réplica.
- Hash señuelo se genera en `New` con bcrypt coste 12 (~250 ms de arranque).

## deploy_queue
Añadida línea #5 (según T9).
