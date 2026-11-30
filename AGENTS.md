# AGENTS — fleet-rabbit

App web de gestión logística y rastreo GPS. Meta: **10.000 equipos**. Fase 1 en
el VPS de Cabbity vía Dokploy. Diagrama:
https://claude.ai/artifact/XxAzCZXZpr2vKZ8P8oxZiF

## Mapa del repo

| Ruta | Qué es | `project` |
|---|---|---|
| `services/` | Módulo Go 1.26: un binario por servicio en `cmd/` (`ingest`, `migrate`; vienen `api`, `realtime`, `rules`, `planner`), lógica en `internal/<svc>`, mensajes compartidos en `pkg/contracts`, migraciones goose en `migrations/` | `backend` |
| `web/` | Vue 3 + Vite + TS (todavía no existe: feature #8) | `web` |
| `deploy/` | `compose.yml` (Postgres+Timescale+PostGIS, BD de Traccar, RabbitMQ, Traccar, servicios), `traccar/traccar.xml`, `.env.example` | `infra` |
| `design/` | Handoff de diseño (el sistema de diseño se llamaba «Flota»: se conservan sus clases `fl-*` y `window.Flota`, pero el producto se llama **fleet-rabbit**): `HANDOFF.md` (reglas de producto y estados de pedido), `design-system/` (tokens, componentes React de referencia, íconos), `prototipo/*.dc.html` | solo lectura |
| `docs/` | `architecture.md`, `conventions.md`, `specs.md`, `skills.md` | `harness` |
| `specs/<name>/` | Specs SDD | — |
| `progress/` | `current.md`, `deploy_queue.md`, informes `impl_`/`review_`/`sec_` | — |
| `feature_list.json` | Cola de features (escribir solo con `./init.sh backlog`) | — |

## Verificación

| Quién | Comando |
|---|---|
| implementer / reviewer | `./init.sh feature <id> --test ./internal/<svc>/...` (backend) · `./init.sh feature <id> [--test src/…test.ts]` (web) · `./init.sh feature <id>` (infra, harness) |
| humano, antes de desplegar | `./init.sh backend` · `./init.sh web` · `./init.sh infra` · `./init.sh smoke` |

- Go **no** está en el host: los gates corren en `golang:1.26-alpine` con caché en
  `.cache/`. Para comandos sueltos:
  `docker run --rm -u $(id -u):$(id -g) -e HOME=/tmp -e GOMODCACHE=/c/gomod -e GOCACHE=/c/gobuild -v $PWD/.cache:/c -v $PWD/services:/src -w /src golang:1.26-alpine go <cmd>`.
- `./init.sh smoke` levanta el stack (`docker compose up --build --wait`), manda una
  posición OsmAnd y exige que aparezca en `positions`. Necesita `deploy/.env`.
  Remoto: `SMOKE_SSH=cabbity SMOKE_PROJECT=<appName de Dokploy> ./init.sh smoke` (sin `up`, vía ssh).
  Siempre borra lo que siembra (deja 1 fila fija en `tc_devices`).
- `docker compose up -d` corre la **imagen**, no el código del árbol: tras cambiar
  `services/` hace falta `--build` antes de decir «verificado contra el stack».

## Stack local

```sh
cd deploy && cp .env.example .env    # contraseñas locales
docker compose up -d --build
docker compose logs -f traccar ingest
```

Puertos locales: 5027 Teltonika, 5023 GT06, 5004 Queclink, 5055 OsmAnd (HTTP, solo 127.0.0.1).
RabbitMQ y Postgres no se publican; entra con `docker compose exec`.

## Commits

Este repo es independiente (no el de `apps/`). Commit solo cuando el humano lo
pida, uno por feature, con allowlist exacta:

```sh
./init.sh commit "feat(ingest): …" services/internal/ingest/ingest.go services/internal/ingest/ingest_test.go
```

## Deploy

Dokploy en el VPS de Cabbity (ver `CLAUDE.md` global: API key en
`~/.config/dokploy/cabbity.env`, nunca impresa ni copiada al repo). Lo que un push
no aplica solo (migración con pasos manuales, variable de entorno nueva, volumen,
puerto) va en `progress/deploy_queue.md`.

## Estado del harness

- Flujo SDD y estados: `docs/specs.md`. Checkpoints del reviewer: `CHECKPOINTS.md`.
- El grafo (`graphify-out/`) indexa `services/`, `web/` y `deploy/`; `design/` se
  excluye en `.graphifyignore`.
