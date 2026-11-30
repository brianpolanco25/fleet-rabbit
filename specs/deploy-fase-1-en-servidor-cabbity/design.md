# Design — deploy-fase-1-en-servidor-cabbity

## Decisiones

**App Dokploy.** Proyecto `fleet-rabbit` (entorno `production`), una app Compose:

| campo | valor |
|---|---|
| `composeType` | `docker-compose` (no `stack`: el compose usa `build:` y `depends_on.condition`) |
| `sourceType` | `github`, `githubId` del proveedor `Dokploy-2026-03-02-m9k030` (`v1sEZtcMrrk5hRGECXgtP`) |
| `owner` / `repository` / `branch` | `brianpolanco25` / `fleet-rabbit` / `main` |
| `composePath` | `./deploy/compose.yml` (rutas relativas `../services` y `./traccar/traccar.xml` resuelven dentro del clon) |
| `env` | `POSTGRES_PASSWORD=<openssl rand -hex 24>` y `RABBITMQ_PASSWORD=<openssl rand -hex 24>` |
| `autoDeploy` | `true` (un push a `main` redespliega) |
| dominios | ninguno: fase 1 no tiene HTTP público (llega con `api`/`web`) |

Mismo patrón que los otros proyectos del servidor (Efactil, Cabbity Health: origen
GitHub con build en el VPS). Hex porque las contraseñas van dentro de URLs
(`postgres://…`, `amqp://…`) y un `@`, `/` o `:` las rompería.

**Exposición.** En el VPS no hay firewall (ufw inactivo, `DOCKER-USER` vacío, sin
firewall de proveedor), y además Docker publica saltándose ufw. Por tanto la
regla es: *publicado en 0.0.0.0 = público; no publicado = privado.* Hoy solo
`traccar` publica puertos. Cambio mínimo, una línea, sin override ni segundo compose:

```yaml
      - "127.0.0.1:5055:5055"   # osmand: localhost only (smoke via ssh, tests)
```

El smoke local sigue funcionando (`curl localhost:5055`) y en producción el 5055
solo se alcanza desde el propio VPS. 8082, 5432, 5672 y 15672 ya no se publican.

**Memoria.** Los límites del compose suman 3200 MiB (< 3584): la cota se cumple por
construcción. Se mide además con `docker stats` tras el smoke (T8).

**Smoke remoto.** `smoke()` de `init.sh` gana un modo remoto por variables de
entorno (patrón ya usado por los scripts: config por env):

- `SMOKE_SSH` (alias ssh, p. ej. `cabbity`) y `SMOKE_PROJECT` (el `appName` de
  Dokploy = nombre del proyecto compose; contenedores `<appName>-postgres-1`,
  `<appName>-traccar-db-1`).
- Remoto: no hace `up`. SQL por **stdin** (`printf '%s' "$sql" | ssh "$SMOKE_SSH"
  docker exec -i "$SMOKE_PROJECT-postgres-1" psql -U fleet_rabbit -d fleet_rabbit -tA`)
  para no pelear con el quoting de ssh; el `curl` se ejecuta en el VPS con la URL
  entre comillas simples (`ssh "$SMOKE_SSH" "curl -fsS -m 5 '$url'"`).
- Local: igual que hoy, pero también SQL por stdin (`compose exec -T postgres psql … -tA`)
  para que ambos modos compartan las mismas sentencias.
- Limpieza (R11), siempre tras sembrar, éxito o fallo:
  - BD principal: `DELETE FROM positions WHERE device_id IN (SELECT id FROM gps_devices WHERE imei='000000000000001');
    DELETE FROM gps_devices WHERE imei='000000000000001'; DELETE FROM tenants WHERE name='smoke' AND NOT EXISTS (SELECT 1 FROM gps_devices d WHERE d.tenant_id=tenants.id);`
  - `traccar-db` (usuario/BD `traccar`): `DELETE FROM tc_positions WHERE deviceid IN (SELECT id FROM tc_devices WHERE uniqueid='000000000000001');`
  - La fila de `tc_devices` se **conserva** (huella fija de 1 fila reutilizada en
    cada corrida): borrarla por SQL deja la caché de dispositivos de Traccar
    incoherente y el siguiente smoke fallaría al insertar `tc_positions`.
  - La posición es del día actual: su chunk no está comprimido (política de 2 días),
    así que el `DELETE` sobre la hypertable funciona.

## Archivos a tocar

- `deploy/compose.yml` — 1 línea: 5055 → `127.0.0.1:5055:5055`.
- `init.sh` — `smoke()`: modo remoto (`SMOKE_SSH`/`SMOKE_PROJECT`), SQL por stdin,
  limpieza; cabecera de uso con la línea del modo remoto.
- `AGENTS.md` — línea del smoke remoto en § Verificación y «5055 OsmAnd (HTTP, solo
  127.0.0.1)» en § Stack local.
- `progress/deploy_queue.md` — corregir #1 (no hay firewall que abrir; Docker
  publica 5027/5023/5004) y añadir #3 (crear app Dokploy con la tabla de arriba).

## Firmas

- `smoke()` sin argumentos; lee `SMOKE_SSH`, `SMOKE_PROJECT`. Helpers locales a la
  función (`sql_main`, `sql_traccar`, `http_get`), sin funciones globales nuevas.

## Mensajes / tablas

Ninguno nuevo. El smoke escribe y borra en `tenants`, `gps_devices`, `positions`
(BD principal) y `tc_positions` (traccar-db).

## Errores

- `SMOKE_SSH` sin `SMOKE_PROJECT` → `err` y return antes de cualquier ssh (R12).
- Fallo de siembra → `err`, return (no hay nada que limpiar).
- Fallo de `curl` o timeout → `err`, pero la limpieza corre igual.
- ssh inaccesible → los comandos fallan y se reportan con `err`; no hay reintentos.

## Riesgos que el humano acepta al aprobar

- `database.registerUnknown=true` sigue activo (docs/architecture.md § Pendientes lo
  pide apagar *antes* de exponer puertos). Con los puertos públicos, cualquier
  equipo que conecte crea filas en `tc_devices`/`tc_positions` (sin retención) y
  mensajes en la cola; `ingest` los descarta porque el IMEI no está en
  `gps_devices`. Aceptable mientras no exista `api`; si no se acepta, esta feature
  debe esperar a la del `api` o dejar `blocked`.
- Fuera de alcance pero visto: el VPS expone públicamente 2377/7946 (Swarm), 3000
  (Dokploy) y 5551-5555 (Postgres de otros proyectos).
- El build de Go corre en el VPS compartido en cada push (CPU puntual).

## Descartado (YAGNI)

- `compose.override.yml` / compose de producción aparte: bind a `127.0.0.1` resuelve
  lo mismo con una línea.
- Reglas ufw/iptables: sin efecto sobre puertos de Docker y nadie las pide; no
  publicar ya basta.
- Dominio/Traefik para la UI de Traccar: no hay HTTP público en fase 1; se entra por
  `ssh` + `docker exec` si hace falta.
- Medición de memoria dentro de `init.sh`: es una comprobación puntual, va como
  comando documentado en T8.
- Crear la app por API desde un script: es una sola vez; se hace a mano (UI o curl)
  tras aprobación.
