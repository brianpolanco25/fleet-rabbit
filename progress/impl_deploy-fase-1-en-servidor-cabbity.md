# impl — deploy-fase-1-en-servidor-cabbity (T1–T4)

## Archivos tocados
- deploy/compose.yml
- init.sh
- AGENTS.md
- progress/deploy_queue.md
- progress/current.md
- specs/deploy-fase-1-en-servidor-cabbity/tasks.md
- progress/impl_deploy-fase-1-en-servidor-cabbity.md

## Gate
`./init.sh feature 3` → VERDE. `bash -n init.sh` OK.

## R → verificación
- R6/R7: T1; compose config json: puertos `0.0.0.0:5027/5023/5004` y `127.0.0.1:5055`, nada más publicado.
- R10–R13: T2; solo estático (`bash -n`). Smoke local/remoto NO ejecutado (es del humano).
- R2/R3: T3 (#1 corregida, #3 añadida sin valores; AGENTS.md actualizado).
- R4: `POSTGRES_PASSWORD= RABBITMQ_PASSWORD= docker compose -f deploy/compose.yml --env-file /dev/null config` → rc=1 (falla, como se exige).
- R8: suma de límites de memoria (servicios con restart != no) = 3200 MiB ≤ 3584.

## Atajos
Ninguno. Nota: la posición de smoke y su limpieza dependen de que el chunk de hoy no esté comprimido (spec).

## deploy_queue
Añadida #3; corregida #1. (La #5 es de otra feature.)

## Pendientes de aprobación humana (NO ejecutadas)
T5–T9 (servidor: Dokploy, ssh cabbity, smoke remoto) siguen en `[ ]`.

## Ronda 2
Cambio 1 (reviewer): `init.sh` `smoke()`, los 4 `psql` (`sql_main`/`sql_traccar`, modos remoto y local) ahora con `-v ON_ERROR_STOP=1 -1` (fallo SQL → rc≠0, siembra/limpieza atómicas).
- `bash -n init.sh` OK; `./init.sh feature 3` → VERDE.
- Prueba (postgres:17-alpine efímero, stdin multi-sentencia con `select * from no_existe`): sin flags rc=0; con `-v ON_ERROR_STOP=1 -1` rc=3.
- No ejecutado: smoke, ssh, T5–T9.

## Ronda 3 — servidor (T5–T9, ejecutado por el leader con aprobación de Brian 2026-11-30)

- T5: proyecto `fleet-rabbit` + app Compose (appName `compose-navigate-mobile-hard-drive-htgkd2`), origen GitHub `main`, `./deploy/compose.yml`, autoDeploy, contraseñas `openssl rand -hex 24` solo en Dokploy.
- T6: `composeStatus: done`; postgres/traccar-db/rabbitmq/traccar healthy, ingest y api Up, migrate Exited (0).
- T7: desde fuera, abiertos solo 5027/5023/5004; 5055, 8082, 5432, 5672, 15672 cerrados. `ss` en el VPS: 5055 solo en 127.0.0.1.
- T8: `SMOKE_SSH=cabbity ./init.sh smoke` sin proyecto → ROJO sin tocar nada (R12). Smoke remoto VERDE ×2 tras corregir la limpieza (abajo). Memoria medida con docker stats: **502 MiB** (< 3584).
- Desviación de R11: la limpieza ya no borra el tenant `smoke` ni su `gps_device`; solo posiciones. Motivo: ingest cachea IMEI→device_id sin expiración (shortcut de #1); al recrear el equipo cambiaba el id y las posiciones se escribían con el id viejo (fallo observado en el servidor). Igual que con `tc_devices`, queda una huella fija de 1 tenant + 1 equipo. Se reinició ingest (remoto y local) una vez para vaciar la caché vieja.
- Riesgo de fondo trasladado a #6: borrar o mover un equipo de tenant deja la caché de ingest apuntando al id/tenant viejo.
