# Review — feature 3 (alcance T1–T4)
**Veredicto:** APPROVED (ronda 2)
## Trazabilidad
- R1, R5, R9: pendiente de T5–T9
- R2/R3: [x] verificación manual: deploy_queue #3 sin valores; `deploy/.env` ignorado
- R4: [x] verificación estática documentada (`:?` en compose.yml, config con env vacío rc=1)
- R6/R7: [x] deploy/compose.yml:71 `127.0.0.1:5055:5055`; resto sin puertos (T7 externo pendiente)
- R8: [x] 3200 MiB documentado
- R10: [x] lógica remota presente; ejecución real pendiente de T8
- R11: [x] limpieza ahora falla ruidosamente ante error SQL (ON_ERROR_STOP)
- R12: [x] `SMOKE_SSH=x ./init.sh smoke` → ROJO sin ejecutar nada (probado)
- R13: [x] mismo fix; smoke local lo corre el leader
## Tasks
T1–T4 `[x]` con evidencia; T5–T9 `[ ]` correcto (esperan aprobación humana).
## Checkpoints
- C1 [x] `./init.sh feature 3` VERDE · C2 n/a · C3 ver arriba · C4 [x] · C5 [x] · C6 [x] · C7 [x] · C8 [x] · C9 [x] #1 corregida, #3 añadida · C10–C14 n/a · C15 [x]
## Cambios requeridos
1. init.sh:~194-196 y ~214-217 (`sql_main`/`sql_traccar`, ambos modos): `psql` leyendo de stdin devuelve exit 0 aunque una sentencia falle (antes, con `-c` multi-sentencia, fallaba y era una transacción). Sin `ON_ERROR_STOP`, el `|| err "no se pudo sembrar"` y el `|| err "falló la limpieza"` nunca disparan ante error SQL: falso VERDE y basura silenciosa (viola R11). Añade `-v ON_ERROR_STOP=1 -1` a los 4 `psql` (el `-1` hace atómico sembrar/limpiar, evita tenant `smoke` huérfano si falla el 2.º INSERT, ya que si la siembra falla se hace `return` sin limpiar).
Resto de la lógica OK: modo remoto por ssh, URL entre comillas simples, limpieza tras fallo de curl/espera, DELETE de tenant solo si `name='smoke'` y sin equipos, tc_devices conservado (justificado). Nombres `<appName>-postgres-1`/`-traccar-db-1` son los de compose v2 (sin container_name); se confirman en T8.

## Ronda 2
Cambio 1 resuelto: los 4 `psql` de `smoke()` llevan `-v ON_ERROR_STOP=1 -1` (init.sh:187,188,193,194). Cada llamada es su propia transacción: siembra (1) y limpieza main (1) y limpieza traccar (1) son independientes, así que la limpieza sigue ejecutándose tras fallo de curl/espera (no está envuelta con la siembra). Un fallo dentro de la limpieza main revierte solo esa llamada y dispara `err`. Lecturas `count(*)` bajo `-1` inocuas; si fallan, n≠1 → err. `./init.sh feature 3` → VERDE.
Sin cambios pendientes. Alcance T1–T4; T5–T9 `[ ]` correctas.
