# Review — feature 5
**Veredicto:** APPROVED

Gate `./init.sh feature 5 --test ./internal/api/...` -> VERDE. Integración (`-tags integration`, stack local) -> ok.

## Trazabilidad
- R1: [x] verificación manual documentada (arranque + migrate); Ping/exit≠0 en `cmd/api/main.go:30-32`
- R2,R3: [x] `TestLoginOK`
- R4: [x] `TestLoginEmailNormalized`
- R5: [x] `TestLoginBadCredentialsIdentical` (señuelo bcrypt en api.go:99-103)
- R6: [x] `TestLoginBadRequest` (MaxBytesReader 4 KiB)
- R7: [x] `TestMeInvalidSession`
- R8: [x] `TestExpiredSession`
- R9,R10: [x] `TestLogoutAndMe`
- R11,R14,R15: [x] `TestStoreIntegration` (store_integration_test.go)
- R12,R13: [x] `TestTenantIsolation`
- R16: [x] `TestNoHashLeak`
- R17: [x] `TestRateLimit`; R18: [x] `TestClientIP`
- R19: [x] wantErr en los errores; R20: [x] `TestInternalError`

## Tasks
T1..T9 todas `[x]`.

## Checkpoints
- C1: [x] C2: [x] C3: [x] C4: [x]
- C5: [x] C6: [x] (x/crypto añadida a la lista aprobada, justificada en design.md)
- C7: [x] `docs/conventions.md` (project harness) lo pide explícitamente T2 y design.md "Archivos a tocar"; no es fuera de alcance. compose.yml: solo bloque `api` (la línea 5055 de #3 se ignora); `web/` ignorado.
- C8: [x] sin secretos; hash señuelo generado en runtime.
- C9: [x] entrada #5 en deploy_queue.md (sin variables ni puertos nuevos; migración 00002 nueva).
- C10: [x] tenant solo de la sesión; `Device` filtra `tenant_id` + `withTenant` (SET LOCAL ROLE fleet_api + set_config, fail-closed). `users`/`sessions` sin RLS por diseño (auth previa al tenant). Única query de negocio: devices.
- C11: [x] `internal/api` no importa otros `internal/*`; `users`/`sessions` escritas solo por api.
- C12: n/a
- C13: [x] queries por PK; limiter acotado a 10k entradas.
- C14: n/a
- C15: [x] el bloque `api` no publica puertos.

Seguridad: token 32 B crypto/rand, solo SHA-256 en BD (lookup por PK, sin comparación en Go); bcrypt con señuelo; mismo 401 para ambos casos; 429 antes de verificar contraseña; cuerpo limitado; timeouts del servidor.

## Cambios requeridos
Ninguno.

Notas no bloqueantes: `ctx` de `clientIP` confía en el último XFF (según spec R18; válido solo detrás de Traefik). Datos de prueba locales dejados en la BD (declarado).
