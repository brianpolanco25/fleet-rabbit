# Convenciones

## Generales

- Código, identificadores y comentarios en inglés; textos al usuario, docs, specs
  y commits en español.
- Commits: Conventional Commits (`feat:`, `fix:`, `refactor:`, `docs:`, `chore:`),
  uno por feature, con `./init.sh commit <mensaje> <archivos>...`.
- Comentarios solo para el porqué. Atajos con límite conocido:
  `// shortcut: <límite>, <cuándo mejorarlo>`.
- Nunca secretos en el repo: `deploy/.env` está ignorado; en producción van en
  variables de Dokploy.

## Go (`services/`)

- Un módulo (`github.com/brianpolanco25/fleet-rabbit/services`), un binario por servicio en `cmd/<svc>/main.go`. `main` solo
  conecta dependencias y llama a `internal/<svc>`.
- **Segmentación:** `internal/<svc>` no importa `internal/<otro>`. El único
  paquete compartido es `pkg/contracts` (forma de los mensajes de la cola). Si
  hace falta otro helper común, va en `internal/platform` y no contiene lógica de
  negocio.
- Cada tabla tiene **un** servicio dueño que la escribe; los demás leen o piden por
  mensaje/HTTP. Dueños actuales: `positions` → ingest; `tenants`, `gps_devices`,
  `users`, `sessions` → api (ingest solo lee `tenants`/`gps_devices`; realtime solo
  lee `sessions`).
- Biblioteca estándar primero: `net/http` (rutas de Go 1.22+), `log/slog`,
  `context`. Dependencias aprobadas: `pgx/v5`, `amqp091-go`, `goose/v3`,
  `valkey-go`, `coder/websocket`, `golang.org/x/crypto` (bcrypt). Otra dependencia necesita justificarse en el
  `design.md`.
- SQL a mano con `pgx` (sin ORM). Siempre parametrizado; nunca concatenar input.
- Errores: `fmt.Errorf("contexto: %w", err)`; se loguean una sola vez, en el borde.
  Logs con `slog` en JSON, claves en snake_case.
- Configuración solo por variables de entorno (`DATABASE_URL`, `AMQP_URL`, …),
  documentadas en `deploy/compose.yml`.
- Apagado limpio con `signal.NotifyContext`; si una dependencia muere, el proceso
  sale con código ≠ 0 y Docker lo reinicia.
- `gofmt` obligatorio (el gate falla si hay archivos sin formatear).

## Mensajería (RabbitMQ)

- Exchanges topic y durables. Colas de trabajo: quorum, nombre `<svc>.<qué>`.
  Colas de fan-out (realtime): exclusivas y auto-delete por réplica.
- **Ack solo después de persistir.** Todo consumidor es idempotente (una reentrega
  no duplica ni rompe).
- Un mensaje inválido se descarta con log `warn` (nunca se reencola en bucle).
- Cambios en `pkg/contracts` son compatibles hacia atrás (añadir campos, no
  renombrar ni quitar) mientras haya productores o consumidores viejos.

## Base de datos

- Migraciones goose en `services/migrations/NNNNN_<nombre>.sql`, siempre una
  **nueva**; nunca editar una ya aplicada.
- Toda tabla de negocio lleva `tenant_id` y toda query de negocio filtra por él.
- Tablas de series de tiempo: hypertable con compresión y retención explícitas.
- Coordenadas: `lat`/`lon` double en series de tiempo; PostGIS `geometry(…, 4326)`
  para geocercas y rutas.

## Web (`web/`)

- Vue 3 `<script setup lang="ts">`, Pinia para estado, toda llamada HTTP por un
  cliente único desde los stores (nada de `fetch` suelto en componentes).
- Solo tokens de `design/design-system/tokens.css`; clases `fl-*`; contrato de
  props en `design/design-system/components/index.d.ts`.
- Reglas de diseño no negociables en `design/HANDOFF.md`: estado nunca solo con
  color, `accent` solo para ruta recorrida y unidad seguida, datos en IBM Plex
  Mono, español dominicano con tuteo, hora 24 h `America/Santo_Domingo`, sin emoji.
- Listas grandes virtualizadas o paginadas; nunca renderizar miles de nodos.

## Rendimiento (meta 10.000 equipos)

- Nada de queries sin límite ni N+1 en caminos calientes (ingest, rules, realtime).
- Escrituras en lote (`COPY`); lecturas de última posición desde Valkey, no de
  `positions`.
