# Arquitectura de fleet-rabbit

Diagrama: https://claude.ai/artifact/XxAzCZXZpr2vKZ8P8oxZiF

## Flujo de una posición

1. El equipo GPS (Teltonika 5027, GT06 5023, Queclink 5004, OsmAnd HTTP 5055) se conecta a **Traccar**.
2. Traccar decodifica y publica `PositionData` JSON en el exchange topic `gps`, routing key `positions` (eventos en `events`).
3. **ingest** consume la cola quorum `ingest.positions`, agrupa 500 mensajes o 1 s, hace `COPY` a una tabla temporal e `INSERT … ON CONFLICT DO NOTHING` en la hypertable `positions`. Hace ack solo después del commit, así que una caída no pierde datos y una reentrega no duplica.
4. IMEIs que no están en `gps_devices` se descartan con un log.

## Servicios

| Servicio | Estado | Responsabilidad |
| --- | --- | --- |
| `ingest` | hecho | Posiciones → TimescaleDB |
| `migrate` | hecho | Migraciones goose (one-shot antes de los servicios) |
| `rules` | pendiente | Geocercas, estados de pedido, alertas → `domain.events` |
| `realtime` | pendiente | WebSocket por bbox; última posición en Valkey (GEO) |
| `api` | pendiente | Auth, maestros, rutas, pedidos, pruebas de entrega |
| `planner` | pendiente | VROOM + Valhalla |

Regla: ningún servicio importa `internal/` de otro ni escribe tablas de otro. El único código compartido es `services/pkg/contracts`.

## Stack

- Backend: Go 1.26, `net/http`, `pgx`, `amqp091-go`, `goose`, `slog`. Imágenes distroless.
- Frontend: Vue 3 + Vite + TS, Pinia, MapLibre GL (SPA; Nuxt descartado: todo va detrás de login y el mapa es 100% cliente).
- Datos: PostgreSQL 17 + PostGIS + TimescaleDB (`timescaledb-ha`), RabbitMQ 4, Valkey, MinIO.
- Retención: `positions` comprimida a los 2 días, borrada a los 90.

## Correr local

```sh
cd deploy && cp .env.example .env   # pon contraseñas
docker compose up -d --build
# equipo de prueba
docker compose exec postgres psql -U fleet_rabbit -d fleet_rabbit -c "INSERT INTO tenants(name) VALUES ('Prueba'); INSERT INTO gps_devices(tenant_id, imei, protocol) VALUES (1,'864893045120','osmand');"
curl "http://localhost:5055/?id=864893045120&lat=18.4861&lon=-69.9312&speed=25&timestamp=$(date +%s)"
```

Tests: `./init.sh backend` · flujo completo sobre el stack real: `./init.sh smoke`.

## Despliegue

- **Fase 1:** VPS de Cabbity (4 vCPU, 15 GB compartidos, ~8 GB libres) vía Dokploy, una réplica por servicio, presupuesto ~3,5 GB. Feature #3.
- **10.000 equipos:** mismo `compose.yml` en un servidor dedicado (8 vCPU / 32 GB / NVMe), réplicas `ingest ×2 · rules ×2 · realtime ×2 · api ×2`; BD en nodo aparte si crece.
- Públicos: solo los puertos GPS de Traccar (5027, 5023, 5004) y HTTPS/WSS por Traefik. Postgres, RabbitMQ, Valkey, la UI de Traccar y el 5055 quedan internos.

## Pendientes conocidos

- Traccar guarda también sus propias posiciones (`tc_positions`) y no tiene retención: falta un job (pg_cron está en la imagen) que las borre.
- `database.registerUnknown=true`: cualquier IMEI llega a la cola. Antes de exponer puertos, el `api` debe registrar equipos en Traccar y apagar esto.
- Partición por `device_id` (consistent-hash exchange) cuando haya más de una réplica de `rules`; `ingest` no la necesita.
