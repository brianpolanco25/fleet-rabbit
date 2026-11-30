# CHECKPOINTS

Lista que el `reviewer` recorre en cada feature, marcando `[x]` / `[ ]` / `n/a` en
`progress/review_<name>.md`.

## Genéricos

- C1 — **Gate dirigido verde:** `./init.sh feature <id> [--test <ruta>]...` termina
  en exit 0. El gate completo por scope no es de este checkpoint (lo corre el humano).
- C2 — **Tests verdes:** ningún test del paquete o archivo tocado en rojo.
- C3 — **Trazabilidad:** cada `R<n>` tiene al menos un test concreto (o
  verificación manual documentada en `infra` y UI sin lógica). Sin huecos.
- C4 — **Tasks completas:** todas `[x]` o justificadas en `progress/impl_<name>.md`.
- C5 — **Arquitectura:** respeta `docs/architecture.md`.
- C6 — **Convenciones:** respeta `docs/conventions.md`.
- C7 — **Alcance:** toca solo su `project` (en `backend`, como mucho el bloque de
  su propio servicio en `deploy/compose.yml`). Nada fuera del spec.
- C8 — **Sin secretos:** ni `.env`, ni contraseñas, ni la API key de Dokploy en el diff.

## Específicos de fleet-rabbit

- C9 — **Migraciones y cola de deploy:** el cambio de esquema es una migración
  nueva. Si trae migración, variable de entorno, volumen, puerto o paso manual,
  tiene su entrada en `progress/deploy_queue.md`; si no, no.
- C10 — **Multi-tenant (backend):** toda query de negocio filtra por el `tenant_id`
  del usuario o del equipo; ningún endpoint ni mensaje WebSocket cruza tenants.
- C11 — **Segmentación de servicios (backend):** ningún `internal/<svc>` importa
  otro `internal/<svc>`; solo el servicio dueño escribe su tabla; lo compartido
  está en `pkg/contracts`.
- C12 — **Mensajería (backend):** ack solo después de persistir, consumidor
  idempotente, mensaje inválido descartado con log (sin bucle de reencolado),
  contratos compatibles hacia atrás.
- C13 — **Escala (backend/web):** sin queries sin límite ni N+1 en caminos
  calientes; listas virtualizadas o paginadas; el mapa solo pide lo que está en vista.
- C14 — **Diseño (web):** solo tokens de `tokens.css` y clases `fl-*`; estado con
  texto o ícono además de color; `accent` solo para ruta recorrida y unidad
  seguida; datos en Plex Mono; textos en español dominicano con tuteo; se cargó
  `frontend-design` y `unslop:unslop`.
- C15 — **Exposición (infra):** solo los puertos GPS de Traccar y el HTTPS de
  Traefik quedan públicos; Postgres, RabbitMQ, Valkey y la UI de Traccar no.
