#!/usr/bin/env bash
#
# init.sh — puerta de verificación del repo fleet-rabbit.
#
#   ./init.sh                              doctor: entorno, backlog y frescura del grafo
#   ./init.sh feature <id> [--test <ruta>]...
#                                          gate DIRIGIDO de una feature (lo corren los agentes)
#   ./init.sh fast <id> [--test <ruta>]... igual, pero exige sdd:false
#   ./init.sh <scope>                      gate COMPLETO de un project (lo corre el humano)
#   ./init.sh smoke                        GPS → Traccar → RabbitMQ → ingest → BD sobre el stack real (humano)
#   SMOKE_SSH=<alias> SMOKE_PROJECT=<appName> ./init.sh smoke   igual, contra el servidor por ssh (sin `up`)
#   ./init.sh validate                     valida feature_list.json
#   ./init.sh backlog add '<json>' | set <id> <status> | done <id>
#   ./init.sh commit <mensaje> <archivo>...  commit con allowlist exacta
#   ./init.sh graph [--check]              actualiza / revisa el grafo graphify
#
# Scopes (= campo `project` de feature_list.json): harness | backend | web | infra
#
# Quién corre qué: implementer y reviewer SOLO `./init.sh feature <id> …`. El gate
# completo por scope y `smoke` son del humano, antes de desplegar.
#
# Go no está instalado en el host: todo lo de `services/` corre en la imagen
# golang con la caché de módulos y de build en .cache/ (gitignored), así que la
# segunda corrida tarda segundos.
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICES="$ROOT/services"
WEB="$ROOT/web"
DEPLOY="$ROOT/deploy"
BACKLOG="$ROOT/feature_list.json"
ARCHIVE="$ROOT/feature_archive.json"
GO_IMAGE="golang:1.26-alpine"
LOCK_DIR="$ROOT/.cache/locks"
FAIL=0

log()  { printf '\n\033[1m▸ %s\033[0m\n' "$*"; }
ok()   { printf '\033[32m  ✓ %s\033[0m\n' "$*"; }
warn() { printf '\033[33m  ! %s\033[0m\n' "$*"; }
err()  { printf '\033[31m  ✗ %s\033[0m\n' "$*"; FAIL=1; }
verdict() {
  echo
  if [ "$FAIL" -eq 0 ]; then printf '\033[32m== VERDE ==\033[0m\n'; else printf '\033[31m== ROJO ==\033[0m\n'; fi
  exit "$FAIL"
}

# Lock por nombre: dos sesiones no escriben el backlog ni corren el mismo gate a la vez.
acquire_lock() {
  mkdir -p "$LOCK_DIR"
  exec 9>"$LOCK_DIR/$1.lock"
  flock -n 9 && return 0
  warn "otra sesión tiene el lock '$1' — esperando (máx 10 min)"
  flock -w 600 9 || { err "timeout esperando el lock '$1'"; return 1; }
}

go_run() {
  mkdir -p "$ROOT/.cache/gomod" "$ROOT/.cache/gobuild"
  docker run --rm -u "$(id -u):$(id -g)" \
    -e HOME=/tmp -e GOMODCACHE=/cache/gomod -e GOCACHE=/cache/gobuild -e GOFLAGS=-buildvcs=false \
    -v "$ROOT/.cache:/cache" -v "$SERVICES:/src" -w /src "$GO_IMAGE" sh -c "$1"
}

compose() {
  local envf="$DEPLOY/.env"
  [ -f "$envf" ] || envf="$DEPLOY/.env.example"
  docker compose -f "$DEPLOY/compose.yml" --env-file "$envf" "$@"
}

# ─── Backlog ──────────────────────────────────────────────────────────────────
backlog_validate() {
  jq -e . "$BACKLOG" >/dev/null 2>&1 || { err "feature_list.json ausente o no es JSON válido"; return 1; }
  jq -e '[.features[].id]|group_by(.)|all(length==1)' "$BACKLOG" >/dev/null || { err "IDs duplicados"; return 1; }
  jq -e 'all(.features[]; .status|IN("pending","spec_ready","in_progress","approved","done","blocked","cancelled"))' "$BACKLOG" >/dev/null \
    || { err "status inválido"; return 1; }
  jq -e 'all(.features[]; .project|IN("harness","backend","web","infra"))' "$BACKLOG" >/dev/null \
    || { err "project inválido (harness|backend|web|infra)"; return 1; }
  jq -e 'all(.features[]; .name|test("^[a-z0-9]+(-[a-z0-9]+)*$"))' "$BACKLOG" >/dev/null || { err "name no es kebab-case"; return 1; }
  jq -e '[.features[].id] as $ids|all(.features[]; (.depends_on//[])|all(. as $d|$ids|index($d)!=null))' "$BACKLOG" >/dev/null \
    || { err "depends_on apunta a un id inexistente"; return 1; }
  jq -e '[.features[]|select(.status=="in_progress")|.project]|group_by(.)|all(length<=1)' "$BACKLOG" >/dev/null \
    || { err "más de un implementer in_progress en el mismo project"; return 1; }
  jq -e 'all(.features[]; .sdd or .status!="spec_ready")' "$BACKLOG" >/dev/null || { err "feature sdd:false en spec_ready"; return 1; }
  if [ -f "$ARCHIVE" ]; then
    jq -se '([.[0].features[].id]-([.[0].features[].id]-[.[1].features[].id]))|length==0' "$BACKLOG" "$ARCHIVE" >/dev/null \
      || { err "un id de feature_list.json ya existe en feature_archive.json"; return 1; }
  fi
  ok "feature_list.json válido ($(jq '.features|length' "$BACKLOG") features)"
}

backlog_write() { # $1 = filtro jq, resto = args de jq
  local filter="$1" tmp; shift
  tmp="$(mktemp "$ROOT/.feature_list.XXXXXX")" || return 1
  if jq "$@" "$filter" "$BACKLOG" >"$tmp"; then mv "$tmp" "$BACKLOG"; else rm -f "$tmp"; err "no se pudo escribir feature_list.json"; return 1; fi
  backlog_validate
}

feature_field() { jq -r --arg id "$1" ".features[]|select((.id|tostring)==\$id)|$2" "$BACKLOG"; }

backlog_cmd() {
  acquire_lock backlog || return 1
  case "${1:-}" in
    add)
      jq -e 'type=="object" and (.id|type=="number") and (.name|type=="string") and (.project|type=="string") and (.status=="pending") and (.sdd|type=="boolean") and (.acceptance|type=="array")' <<<"${2:-}" >/dev/null 2>&1 \
        || { err "uso: backlog add '{\"id\":N,\"name\":\"kebab\",\"project\":\"backend\",\"status\":\"pending\",\"sdd\":true,\"acceptance\":[…]}'"; return 1; }
      jq -e --argjson f "$2" 'any(.features[]; .id==$f.id or .name==$f.name)|not' "$BACKLOG" >/dev/null || { err "id o name ya existe"; return 1; }
      backlog_write '.features += [$f]' --argjson f "$2" ;;
    set)
      local id="${2:-}" st="${3:-}" cur
      case "$st" in pending|spec_ready|in_progress|approved|blocked|cancelled) ;;
        done) err "done es exclusivo del humano: ./init.sh backlog done <id>"; return 1 ;;
        *) err "uso: backlog set <id> pending|spec_ready|in_progress|approved|blocked|cancelled"; return 1 ;; esac
      cur="$(feature_field "$id" .status)"; [ -n "$cur" ] || { err "feature #$id no existe"; return 1; }
      backlog_write '(.features[]|select((.id|tostring)==$id).status) = $st' --arg id "$id" --arg st "$st" && ok "#$id $cur → $st" ;;
    done)
      local id="${2:-}"
      [ "$(feature_field "$id" .status)" = "approved" ] || { err "#$id no está en approved"; return 1; }
      backlog_write '(.features[]|select((.id|tostring)==$id).status) = "done"' --arg id "$id" && ok "#$id → done" ;;
    *) err "uso: ./init.sh backlog add '<json>' | set <id> <status> | done <id>"; return 1 ;;
  esac
}

# Commit con allowlist: aborta si el índice ya tenía cambios ajenos o si lo staged no coincide.
safe_commit() {
  local msg="${1:-}"; shift || true
  [ -n "$msg" ] && [ "$#" -gt 0 ] || { err "uso: ./init.sh commit <mensaje> <archivo>..."; return 1; }
  git -C "$ROOT" diff --cached --quiet || { err "el índice ya tiene cambios staged ajenos; commit abortado"; return 1; }
  git -C "$ROOT" add -- "$@" || return 1
  if [ "$(printf '%s\n' "$@" | LC_ALL=C sort -u)" != "$(git -C "$ROOT" -c core.quotepath=false diff --cached --name-only | LC_ALL=C sort -u)" ]; then
    git -C "$ROOT" reset -q
    err "lo staged no coincide con la allowlist (¿pasaste un directorio?); commit abortado"; return 1
  fi
  git -C "$ROOT" diff --cached --check || { git -C "$ROOT" reset -q; err "espacios en blanco inválidos"; return 1; }
  git -C "$ROOT" commit -q -m "$msg" && ok "commit $(git -C "$ROOT" rev-parse --short HEAD)"
}

# ─── Grafo ────────────────────────────────────────────────────────────────────
graph_check() {
  local g="$ROOT/graphify-out/graph.json" gts sts
  [ -f "$g" ] || { warn "no hay grafo — ./init.sh graph"; return 1; }
  gts="$(stat -c %Y "$g")"
  sts="$(find "$SERVICES" "$WEB" "$DEPLOY" -type f \( -name '*.go' -o -name '*.sql' -o -name '*.ts' -o -name '*.vue' -o -name '*.yml' \) \
          -not -path '*/node_modules/*' -printf '%T@\n' 2>/dev/null | sort -n | tail -1 | cut -d. -f1)"
  if [ "${sts:-0}" -gt "$gts" ]; then warn "grafo STALE: hay código más nuevo — ./init.sh graph"; return 1; fi
  ok "grafo al día"
}

# ─── Gates por scope ──────────────────────────────────────────────────────────
check_harness() {
  log "harness — sintaxis de init.sh + backlog"
  bash -n "$ROOT/init.sh" && ok "bash -n init.sh" || err "init.sh tiene errores de sintaxis"
  backlog_validate
}

# $1 = paquetes a testear (vacío = ./...)
check_backend() {
  local pkgs="${1:-./...}"
  log "backend — gofmt + go vet + go test ${pkgs}"
  go_run "test -z \"\$(gofmt -l .)\" || { echo 'gofmt pendiente en:'; gofmt -l .; exit 1; }; go vet ./... && go test -count=1 $pkgs" \
    && ok "backend" || err "backend"
}

check_web() {
  local tests="${1:-}"
  log "web — vue-tsc + vitest ${tests:-(todos)}"
  [ -f "$WEB/package.json" ] || { err "web/ todavía no existe (lo crea la feature de scaffold)"; return; }
  [ -d "$WEB/node_modules" ] || { err "falta web/node_modules: pnpm -C web install"; return; }
  pnpm -C "$WEB" run -s typecheck && ok "vue-tsc" || err "vue-tsc"
  # shellcheck disable=SC2086
  pnpm -C "$WEB" exec vitest run $tests && ok "vitest" || err "vitest"
}

check_infra() {
  log "infra — docker compose config"
  compose config --quiet && ok "compose.yml válido" || err "compose.yml inválido"
  if ! command -v xmllint >/dev/null; then warn "xmllint ausente: traccar.xml sin validar"
  elif xmllint --noout "$DEPLOY/traccar/traccar.xml"; then ok "traccar.xml bien formado"
  else err "traccar.xml mal formado"; fi
}

# Prueba de humo sobre el stack real: un equipo OsmAnd de prueba manda una posición
# y tiene que aparecer en `positions` en menos de 30 s. Local por defecto; remoto con
# SMOKE_SSH=<alias ssh> SMOKE_PROJECT=<appName de Dokploy> (no hace `up`). Siempre limpia.
smoke() {
  log "smoke — equipo → Traccar → RabbitMQ → ingest → TimescaleDB"
  local imei=000000000000001 ts n=0
  if [ -n "${SMOKE_SSH:-}" ]; then
    [ -n "${SMOKE_PROJECT:-}" ] || { err "SMOKE_SSH requiere SMOKE_PROJECT (appName de Dokploy)"; return; }
    sql_main() { printf '%s' "$1" | ssh "$SMOKE_SSH" docker exec -i "$SMOKE_PROJECT-postgres-1" psql -U fleet_rabbit -d fleet_rabbit -tA -v ON_ERROR_STOP=1 -1; }
    sql_traccar() { printf '%s' "$1" | ssh "$SMOKE_SSH" docker exec -i "$SMOKE_PROJECT-traccar-db-1" psql -U traccar -d traccar -tA -v ON_ERROR_STOP=1 -1; }
    http_get() { ssh "$SMOKE_SSH" "curl -fsS -m 5 '$1'"; }
  else
    [ -f "$DEPLOY/.env" ] || { err "falta deploy/.env (cp deploy/.env.example deploy/.env)"; return; }
    compose up -d --build --wait >/dev/null 2>&1 || { compose ps; err "el stack no levantó"; return; }
    sql_main() { printf '%s' "$1" | compose exec -T postgres psql -U fleet_rabbit -d fleet_rabbit -tA -v ON_ERROR_STOP=1 -1; }
    sql_traccar() { printf '%s' "$1" | compose exec -T traccar-db psql -U traccar -d traccar -tA -v ON_ERROR_STOP=1 -1; }
    http_get() { curl -fsS -m 5 "$1"; }
  fi
  sql_main "INSERT INTO tenants(name) SELECT 'smoke' WHERE NOT EXISTS (SELECT 1 FROM tenants WHERE name='smoke');
    INSERT INTO gps_devices(tenant_id, imei, protocol) SELECT id, '$imei', 'osmand' FROM tenants WHERE name='smoke' ON CONFLICT (imei) DO NOTHING;" >/dev/null \
    || { err "no se pudo sembrar el equipo de prueba"; return; }
  ts="$(date +%s)"
  if http_get "http://localhost:5055/?id=$imei&lat=18.4861&lon=-69.9312&speed=10&timestamp=$ts" >/dev/null; then
    for _ in $(seq 30); do
      n="$(sql_main "SELECT count(*) FROM positions p JOIN gps_devices d ON d.id=p.device_id WHERE d.imei='$imei' AND p.time=to_timestamp($ts)")"
      [ "$n" = 1 ] && break; sleep 1
    done
    [ "$n" = 1 ] && ok "la posición llegó a positions" || err "la posición no llegó en 30 s (docker compose logs traccar ingest)"
  else err "Traccar no aceptó la posición"; fi
  # Limpieza siempre. La fila de tc_devices se conserva: borrarla por SQL deja incoherente la caché de Traccar.
  sql_main "DELETE FROM positions WHERE device_id IN (SELECT id FROM gps_devices WHERE imei='$imei');
    DELETE FROM gps_devices WHERE imei='$imei';
    DELETE FROM tenants WHERE name='smoke' AND NOT EXISTS (SELECT 1 FROM gps_devices d WHERE d.tenant_id=tenants.id);" >/dev/null \
    && sql_traccar "DELETE FROM tc_positions WHERE deviceid IN (SELECT id FROM tc_devices WHERE uniqueid='$imei');" >/dev/null \
    || err "falló la limpieza del smoke (revisar gps_devices/tenants 'smoke' y tc_positions)"
}

doctor() {
  log "doctor — entorno"
  for t in docker jq flock git curl; do command -v "$t" >/dev/null && ok "$t" || err "falta $t"; done
  docker info >/dev/null 2>&1 && ok "docker daemon activo" || err "docker daemon inaccesible"
  docker image inspect "$GO_IMAGE" >/dev/null 2>&1 && ok "$GO_IMAGE disponible" || warn "falta $GO_IMAGE (se descarga en el primer gate)"
  command -v pnpm >/dev/null && ok "pnpm $(pnpm -v)" || warn "pnpm ausente (lo necesita web/)"
  [ -f "$WEB/package.json" ] && ok "web/ presente" || warn "web/ todavía no existe"
  [ -f "$DEPLOY/.env" ] && ok "deploy/.env presente" || warn "falta deploy/.env (smoke y compose up lo necesitan)"
  log "backlog"
  backlog_validate
  jq -r '.features|group_by(.status)[]|"    \(.[0].status): \(length)"' "$BACKLOG"
  log "graphify"
  if command -v graphify >/dev/null; then graph_check || true; else warn "graphify no instalado"; fi
  echo
  echo "Feature: ./init.sh feature <id> [--test <ruta>] · completo (humano): ./init.sh harness|backend|web|infra · ./init.sh smoke"
}

# ─── Dispatch ─────────────────────────────────────────────────────────────────
case "${1:-}" in
  "") doctor; verdict ;;
  validate) backlog_validate; verdict ;;
  backlog) shift; backlog_cmd "$@"; verdict ;;
  commit) shift; safe_commit "$@"; verdict ;;
  smoke) acquire_lock infra && smoke; verdict ;;
  graph)
    if [ "${2:-}" = "--check" ]; then graph_check || FAIL=1
    else acquire_lock graph && graphify update "$ROOT" && ok "grafo actualizado" || err "graphify update falló"; fi
    verdict ;;
  harness|backend|web|infra)
    acquire_lock "$1" || verdict
    "check_$1"; verdict ;;
  feature|fast)
    mode="$1" id="${2:-}"; shift 2 2>/dev/null || true
    [ -n "$id" ] || { err "uso: ./init.sh $mode <id> [--test <ruta>]..."; verdict; }
    tests=()
    while [ "$#" -gt 0 ]; do
      case "$1" in --test) [ -n "${2:-}" ] || { err "--test requiere ruta"; verdict; }; tests+=("$2"); shift 2 ;;
        *) err "argumento desconocido: $1"; verdict ;; esac
    done
    project="$(feature_field "$id" .project)"
    [ -n "$project" ] || { err "feature #$id no existe"; verdict; }
    [ "$mode" = fast ] && [ "$(feature_field "$id" .sdd)" != false ] && { err "fast solo acepta sdd:false"; verdict; }
    case "$(feature_field "$id" .status)" in in_progress|approved) ;; *) err "#$id está en $(feature_field "$id" .status); el gate requiere in_progress o approved"; verdict ;; esac
    acquire_lock "$project" || verdict
    case "$project" in
      backend) [ "${#tests[@]}" -gt 0 ] || { err "backend exige --test <paquete>, p. ej. --test ./internal/ingest/..."; verdict; }
               check_backend "${tests[*]}" ;;
      web)     check_web "${tests[*]:-}" ;;
      infra)   check_infra ;;
      harness) check_harness ;;
    esac
    verdict ;;
  *) err "comando desconocido: $1 (sin argumentos = doctor)"; verdict ;;
esac
