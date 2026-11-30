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
