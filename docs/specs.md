# Spec Driven Development (SDD)

Proceso obligatorio para toda feature con `"sdd": true` en `feature_list.json`.
Lo leen `spec_author`, `implementer` y `reviewer`.

## Ciclo de vida

```
pending → [spec_author] → spec_ready → ⏸ HUMANO APRUEBA → in_progress
        → [implementer → reviewer] → approved → ⏸ HUMANO → done
                                        └─ blocked (si algo se atasca)
```

Dos puertas humanas, innegociables: aprobar el spec (`spec_ready → in_progress`)
y el cierre (`approved → done`). Ningún agente cruza ninguna.

| estado | significado | quién lo pone |
|---|---|---|
| `pending` | en cola, sin spec | humano o leader |
| `spec_ready` | spec escrito, esperando al humano | `spec_author` |
| `in_progress` | un implementer trabajando **ahora** (0-1 por project) | leader |
| `approved` | revisado, código en el árbol, esperando cierre + commit | reviewer / leader |
| `done` | cerrado | **solo** el humano (`./init.sh backlog done <id>`) |
| `blocked` / `cancelled` | atascada / descartada | leader o humano |

## Consultar y editar `feature_list.json`

Lo escriben varias sesiones: no lo reescribas entero con Write. Consultas con `jq`:

```bash
jq -r '.features|group_by(.status)[]|"\(.[0].status): \(length)"' feature_list.json
jq '.features[]|select(.id==5)' feature_list.json
# lo que espera por el humano
jq '[.features[]|select(.status=="spec_ready" or .status=="approved")|{id,name,status}]' feature_list.json
# siguiente desbloqueada (depends_on en approved/done)
jq '[.features[]|select(.status=="approved" or .status=="done")|.id] as $ok
    | [.features[]|select(.status=="pending")|select((.depends_on//[])|all(. as $d|$ok|index($d)))]
    | sort_by(.id)[0]' feature_list.json
# id libre siguiente (único contra el backlog Y el archivo)
jq -s '[.[].features[].id]|max+1' feature_list.json feature_archive.json
```

Escrituras solo con el wrapper (lock + validación):

```bash
./init.sh backlog add '{"id":13,"name":"mi-feature","project":"backend","status":"pending","sdd":true,"acceptance":["…"]}'
./init.sh backlog set 5 in_progress
./init.sh validate
```

`backlog set` rechaza `done`. Las features cerradas hace tiempo pasan a
`feature_archive.json`; los ids nuevos son únicos contra ambos archivos.

## Esquema

```jsonc
{
  "id": 5,                    // entero único (backlog + archivo)
  "name": "api-auth-y-tenants", // kebab-case; nombra specs/<name>/
  "project": "backend",       // harness | backend | web | infra
  "status": "pending",
  "sdd": true,                // false = fast-path sin spec_author
  "depends_on": [1],          // opcional
  "acceptance": ["…"]         // criterios en lenguaje natural
}
```

## Mapa `project` → ubicaciones y gates

| `project` | Código | Tests | Gate dirigido (agentes) | Gate completo (humano) |
|---|---|---|---|---|
| `backend` | `services/` (Go: `cmd/<svc>`, `internal/<svc>`, `pkg/contracts`, `migrations/`) + el bloque de **su** servicio en `deploy/compose.yml` | `*_test.go` junto al código | `./init.sh feature <id> --test ./internal/<svc>/...` (obligatorio): gofmt + vet de todo + test de lo declarado | `./init.sh backend` |
| `web` | `web/src/` (Vue 3 + Vite) | `web/src/**/*.test.ts` (vitest) | `./init.sh feature <id> [--test <ruta>]`: vue-tsc + vitest | `./init.sh web` |
| `infra` | `deploy/` (compose, traccar.xml, config de Dokploy) | `./init.sh smoke` (humano) | `./init.sh feature <id>`: compose config + traccar.xml | `./init.sh infra` + `./init.sh smoke` |
| `harness` | `init.sh`, `CLAUDE.md`, `AGENTS.md`, `CHECKPOINTS.md`, `docs/`, `.claude/` | — | `./init.sh feature <id>`: bash -n + backlog | `./init.sh harness` |

Las rutas de `--test` en `backend` son patrones de paquete Go relativos a
`services/` (`./internal/ingest/...`). En `web`, rutas relativas a `web/`.

Un test que necesita Postgres/RabbitMQ reales se marca con build tag
`integration` y no entra en el gate dirigido; su verificación va documentada en
`progress/impl_<name>.md` (y el humano la cubre con `./init.sh smoke`).

## requirements.md — EARS estricto

Cada criterio del `acceptance` queda cubierto por al menos un `R<n>`. Numeración
estable (no renumeres; añade al final).

- **Ubiquitous:** `El sistema DEBE <comportamiento>.`
- **Event-driven:** `CUANDO <disparador>, el sistema DEBE <comportamiento>.`
- **State-driven:** `MIENTRAS <estado>, el sistema DEBE <comportamiento>.`
- **Unwanted:** `SI <condición indeseada>, ENTONCES el sistema DEBE <respuesta>.`
- **Optional:** `DONDE <feature presente>, el sistema DEBE <comportamiento>.`

Cada `R<n>` es verificable por un test concreto. Si no, pártelo o márcalo como
blocker. En `infra` y en UI sin lógica, la verificación puede ser manual
documentada (qué se comprobó, con qué comando o aserción).

```markdown
# Requirements — api-auth-y-tenants (feature 5, backend)

- R1: CUANDO un usuario envía correo y contraseña válidos a POST `/api/v1/auth/login`,
  el sistema DEBE devolver 200 con un token de sesión.
- R2: SI la contraseña no coincide, ENTONCES el sistema DEBE responder 401 sin
  revelar si el correo existe.
```

## design.md

```markdown
# Design — api-auth-y-tenants

## Archivos a tocar
- services/cmd/api/main.go (nuevo)
- services/internal/api/auth.go (nuevo)
- services/internal/api/auth_test.go (nuevo)
- services/migrations/00002_users.sql (nuevo)

## Firmas nuevas
- func (s *Server) login(w http.ResponseWriter, r *http.Request)

## Mensajes / tablas
- Tablas nuevas y su dueño (qué servicio escribe).
- Mensajes nuevos en pkg/contracts (exchange, routing key, campos).

## Errores
## Descartado (YAGNI) y alternativa descartada
```

Respeta `docs/architecture.md` y `docs/conventions.md`.

## tasks.md

```markdown
# Tasks — api-auth-y-tenants

- [ ] T1 (R1): Migración 00002_users.sql.
- [ ] T2 (R1,R2): Handler de login.
- [ ] T3 (R1,R2): Test en services/internal/api/auth_test.go.

Gate: ./init.sh feature 5 --test ./internal/api/...
```

El implementer marca `[x]`. El reviewer exige todas en `[x]` o justificadas en
`progress/impl_<name>.md`.

## Evidencia proporcional y fast-path

- **No se generan capturas de pantalla.** Se sustituyen por aserciones (qué
  atributo, estado o fila se comprobó y qué lo haría fallar).
- `sdd:false` (fast-path) para tareas acotadas: sin spec_author, pero con
  implementer, gate dirigido (`./init.sh fast <id> …`), reviewer y las dos
  puertas humanas. `sdd:true` cuando hay contrato nuevo (tabla, mensaje, API),
  integración, seguridad o decisiones de diseño.
