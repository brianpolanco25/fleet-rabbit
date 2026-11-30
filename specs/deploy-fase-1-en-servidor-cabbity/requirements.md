# Requirements — deploy-fase-1-en-servidor-cabbity (feature 3, infra)

Contexto verificado en solo lectura (2026-11-30): VPS `cabbity` (IP pública
137.184.8.195, 4 vCPU, 15 GB, ~8,8 GB disponibles), Docker en modo Swarm con
Dokploy y Traefik en 80/443. **`ufw` inactivo, `DOCKER-USER` vacío y sin firewall
de proveedor** (5555 y 3000 responden desde internet): todo puerto publicado en
`0.0.0.0` es público y todo lo no publicado es inaccesible. Los puertos
5027/5023/5004/5055 están libres. El proveedor GitHub de Dokploy
`Dokploy-2026-03-02-m9k030` ya ve `brianpolanco25/fleet-rabbit`.

## Acceptance 1 — corre en Dokploy, secretos fuera del repo

- R1: El sistema DEBE desplegarse como una app Compose (`composeType: docker-compose`)
  de Dokploy, en el proyecto `fleet-rabbit`, con origen GitHub
  `brianpolanco25/fleet-rabbit`, rama `main`, ruta `./deploy/compose.yml`.
  Verificación: `GET /api/compose.one` devuelve esos campos y `composeStatus: done`;
  en el servidor, `docker ps --filter label=com.docker.compose.project=<appName>`
  muestra `postgres`, `traccar-db`, `rabbitmq`, `traccar` `healthy` e `ingest` `Up`,
  y `migrate` salió con código 0.
- R2: El sistema DEBE tomar `POSTGRES_PASSWORD` y `RABBITMQ_PASSWORD` solo de las
  variables de entorno de la app en Dokploy. Verificación: `git grep` de ambos
  valores en el repo no devuelve nada y `deploy/.env` sigue en `.gitignore`.
- R3: Las contraseñas de producción DEBEN ser hexadecimales (`openssl rand -hex 24`)
  porque van embebidas en `DATABASE_URL` y `AMQP_URL`. Verificación: `ingest` y
  `traccar` conectan (R1 healthy) sin errores de parseo de URL en sus logs.
- R4: SI falta `POSTGRES_PASSWORD` o `RABBITMQ_PASSWORD`, ENTONCES el despliegue
  DEBE fallar antes de crear contenedores. Verificación: `docker compose config`
  con un env vacío termina con error (`:?` ya presente en `compose.yml`).

## Acceptance 2 — solo 5027/5023/5004 públicos

- R5: El sistema DEBE aceptar conexiones TCP desde internet en 5027, 5023 y 5004 de
  137.184.8.195. Verificación: desde fuera del VPS,
  `timeout 4 bash -c '</dev/tcp/137.184.8.195/<p>'` sale 0 para los tres.
- R6: El sistema DEBE publicar el 5055 (OsmAnd) solo en `127.0.0.1`, tanto en local
  como en producción. Verificación: `ssh cabbity ss -tlnH 'sport = :5055'` solo
  muestra `127.0.0.1:5055`, y la prueba TCP externa a 5055 falla.
- R7: El sistema NO DEBE publicar Postgres (5432), `traccar-db`, RabbitMQ (5672,
  15672) ni la UI de Traccar (8082). Verificación: la prueba TCP externa a 5432,
  5672, 15672 y 8082 falla, y `docker ps --format '{{.Ports}}'` de los contenedores
  del stack solo lista `0.0.0.0` en 5027/5023/5004.

## Acceptance 3 — memoria < 3,5 GB

- R8: La suma de `deploy.resources.limits.memory` de los servicios de larga vida DEBE
  ser ≤ 3,5 GB (hoy 1536+256+512+768+128 = 3200 MiB). Verificación: suma sobre
  `docker compose config --format json`.
- R9: MIENTRAS el stack corre en el VPS tras el smoke remoto, la memoria total
  medida con `docker stats --no-stream` de los contenedores del proyecto DEBE ser
  < 3584 MiB. Verificación: el comando de T8 imprime el total y se anota en
  `progress/impl_deploy-fase-1-en-servidor-cabbity.md`.

## Acceptance 4 — smoke contra el servidor

- R10: CUANDO se ejecuta `SMOKE_SSH=cabbity SMOKE_PROJECT=<appName> ./init.sh smoke`,
  el sistema DEBE, sin levantar ni reconstruir nada, sembrar el equipo de prueba,
  enviar una posición OsmAnd a `http://localhost:5055` **desde el VPS** (vía ssh) y
  exigir que aparezca en `positions` en ≤ 30 s.
- R11: CUANDO termina el smoke (local o remoto, con éxito o fallo tras sembrar), el
  sistema DEBE borrar lo que creó: filas de `positions` del IMEI de prueba, su
  `gps_devices`, el tenant `smoke` y las `tc_positions` de ese IMEI en `traccar-db`.
  Verificación: tras el smoke, `SELECT count(*)` de cada una devuelve 0.
- R12: SI `SMOKE_SSH` está definido y `SMOKE_PROJECT` vacío, ENTONCES el smoke DEBE
  fallar con mensaje claro sin ejecutar nada en el servidor.
- R13: MIENTRAS `SMOKE_SSH` no esté definido, el smoke DEBE comportarse como hoy
  (`compose up -d --build --wait` local, posición a `localhost:5055`) más la
  limpieza de R11. Verificación: `./init.sh smoke` local en VERDE.
