# Tasks — deploy-fase-1-en-servidor-cabbity

## Repo (implementer)

- [x] T1 (R6, R7): `deploy/compose.yml`: el 5055 pasa a `"127.0.0.1:5055:5055"`.
      Nada más publica puertos además de 5027/5023/5004.
- [x] T2 (R10, R11, R12, R13): `init.sh` `smoke()`: modo remoto con
      `SMOKE_SSH`/`SMOKE_PROJECT`, SQL por stdin en ambos modos, limpieza siempre
      tras sembrar (ver design.md). Actualizar la línea de uso de la cabecera.
      Comprobar `bash -n init.sh`.
- [x] T3 (R2, R3): `progress/deploy_queue.md`: corregir #1 (sin firewall que abrir)
      y añadir `#3` con los campos de la app Dokploy y las variables (sin valores).
      `AGENTS.md`: smoke remoto y 5055 solo en 127.0.0.1.
- [x] T4 (R4, R8): verificación estática y anotarla en
      `progress/impl_deploy-fase-1-en-servidor-cabbity.md`:
      - `POSTGRES_PASSWORD= RABBITMQ_PASSWORD= docker compose -f deploy/compose.yml --env-file /dev/null config` falla.
      - `docker compose -f deploy/compose.yml --env-file deploy/.env.example config --format json | jq '[.services[]|select(.restart!="no")|.deploy.resources.limits.memory|tonumber]|add/1048576'` ≤ 3584.

Gate: ./init.sh feature 3

Humano, en local, antes de tocar el servidor: `./init.sh infra` y `./init.sh smoke`
(VERDE, y tras él `SELECT count(*) FROM gps_devices WHERE imei='000000000000001'` = 0).
Luego commit (`./init.sh commit …`) y push a `main`.

## Servidor — ⏸ SOLO tras aprobación humana explícita, en este orden

Todas leen la key con `set -a; . ~/.config/dokploy/cabbity.env; set +a` y header
`x-api-key`; nunca se imprime ni se escribe en archivos.

- [x] T5 (R1, R2, R3): Crear en Dokploy el proyecto `fleet-rabbit` y la app Compose
      con los campos de design.md (UI o `project.create` → `compose.create` →
      `compose.update`). Variables generadas en el momento con
      `openssl rand -hex 24`, pegadas solo en Dokploy (guardarlas en el gestor de
      contraseñas del humano, nunca en el repo). Anotar el `appName` resultante.
- [x] T6 (R1): Desplegar (`compose.deploy` o botón Deploy). Verificar con
      `GET /api/compose.one` (`composeStatus: done`) y
      `ssh cabbity "docker ps -a --filter label=com.docker.compose.project=<appName> --format '{{.Names}} {{.Status}}'"`:
      4 healthy, `ingest` Up, `migrate` Exited (0).
- [x] T7 (R5, R6, R7): Desde la máquina del humano (fuera del VPS):
      `for p in 5027 5023 5004 5055 8082 5432 5672 15672; do timeout 4 bash -c "</dev/tcp/137.184.8.195/$p" 2>/dev/null && echo "$p abierto" || echo "$p cerrado"; done`
      → solo 5027/5023/5004 abiertos. Y `ssh cabbity "ss -tlnH 'sport = :5055'"` →
      solo `127.0.0.1:5055`.
- [x] T8 (R10, R11, R12, R9): `SMOKE_SSH=cabbity ./init.sh smoke` → ROJO por R12
      sin tocar el servidor. Luego `SMOKE_SSH=cabbity SMOKE_PROJECT=<appName> ./init.sh smoke`
      → VERDE. Comprobar limpieza: `count(*)` 0 en `gps_devices`/`tenants 'smoke'`
      y en `tc_positions` del IMEI de prueba. Medir memoria:
      `ssh cabbity "docker stats --no-stream --format '{{.MemUsage}}' \$(docker ps -q --filter label=com.docker.compose.project=<appName>)" | awk '{v=$1; m=v~/GiB/?1024:v~/KiB/?1/1024:1; sub(/[A-Za-z]+/,"",v); s+=v*m} END{printf "%.0f MiB\n", s}'`
      → < 3584 MiB; anotar el valor.
- [x] T9: Marcar `#1` y `#3` como aplicados en `progress/deploy_queue.md`.

Rollback si algo falla en T6–T8: `Stop` de la app en Dokploy (los volúmenes quedan);
borrar la app solo con orden explícita del humano.
