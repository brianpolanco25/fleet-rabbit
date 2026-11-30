# Design — api-auth-y-tenants

## Decisiones

1. **Token opaco en BD, no JWT.** 32 bytes aleatorios; en `sessions` se guarda su
   SHA-256 (si se filtra la tabla, los tokens no sirven). Revocar = `DELETE`.
   `realtime` (#7) valida el mismo token leyendo `sessions` (lectura permitida; el
   dueño es `api`).
   Descartado JWT: no se revoca sin lista negra (que vuelve a ser una tabla), exige
   gestión y rotación de clave y una dependencia más.
2. **`Authorization: Bearer`, no cookie.** Contrato más simple para la SPA y para
   la futura app del conductor; sin CSRF.
   Descartada cookie httpOnly: necesita SameSite/CSRF y no aplica a clientes no web.
   El riesgo XSS del token en el cliente se mitiga con CSP en `web` (#8).
3. **bcrypt (`golang.org/x/crypto/bcrypt`), no argon2id.** El acceptance permite
   ambos. bcrypt es una llamada (`CompareHashAndPassword`) con el formato codificado
   incluido; argon2id exige codificar sal/parámetros a mano y ~64 MiB por hash, que
   con el límite de 128 MiB del contenedor tumba el servicio con pocos logins
   concurrentes. Además los usuarios se siembran con `pgcrypto`
   `crypt(pw, gen_salt('bf', 12))`, que produce bcrypt `$2a$` compatible: **no hace
   falta código para crear usuarios**.
   **Dependencia nueva:** `golang.org/x/crypto` (no está en la lista aprobada; la
   biblioteca estándar no trae bcrypt ni argon2; es el módulo semioficial del equipo
   de Go).
4. **RLS como segunda barrera sin secreto nuevo.** La migración crea el rol
   `fleet_api` `NOLOGIN NOBYPASSRLS` con `SELECT` en `tenants` y `gps_devices`, y
   `GRANT fleet_api TO CURRENT_USER`. El `api` sigue conectando con `DATABASE_URL`
   (usuario `fleet_rabbit`, dueño de las tablas) y cada query de negocio corre en
   una transacción que hace `SET LOCAL ROLE fleet_api` +
   `set_config('app.tenant_id', $1, true)`. RLS con `ENABLE` (sin `FORCE`): el
   dueño la salta, así que `ingest` no cambia (R15). Política con
   `current_setting('app.tenant_id')` sin `missing_ok`: si no se fija, la query
   falla (fail-closed, R14).
   Descartado: rol con LOGIN y contraseña propia (otra variable en Dokploy para lo
   mismo); `FORCE ROW LEVEL SECURITY` (rompe `ingest`).
5. **Tests sin Postgres: interfaz mínima `Store`.** Toda la lógica (handlers,
   middleware, vencimiento, rate limit, formato de errores, uso del tenant de la
   sesión) vive en `internal/api` y se prueba con `httptest` + un `fakeStore` en
   memoria que filtra por tenant como lo hace el SQL. El vencimiento se decide en Go
   con un reloj inyectable (`Server.now`), no en el `WHERE`, para que el test de
   token vencido pruebe código real. Las queries SQL y RLS se prueban en
   `store_integration_test.go` con build tag `integration` (fuera del gate
   dirigido, según `docs/specs.md`).
   Descartado: mock de pgx o sqlmock (dependencia y acopla el test al SQL).

## Archivos a tocar

- `services/migrations/00002_auth.sql` (nuevo)
- `services/internal/api/api.go` (nuevo): `Server`, rutas, middleware, handlers, errores, rate limit
- `services/internal/api/store.go` (nuevo): interfaz `Store` + implementación pgx
- `services/internal/api/api_test.go` (nuevo): tests unitarios con `fakeStore`
- `services/internal/api/store_integration_test.go` (nuevo, `//go:build integration`)
- `services/cmd/api/main.go` (nuevo)
- `services/go.mod`, `services/go.sum` (`golang.org/x/crypto`)
- `deploy/compose.yml`: bloque `api`
- `progress/deploy_queue.md`: entrada #5
- `docs/conventions.md` § Go: añadir `golang.org/x/crypto` a dependencias aprobadas y
  `users`, `sessions` → api a dueños de tablas (una línea cada una).

## Migración `00002_auth.sql`

```sql
-- +goose Up
CREATE TABLE users (
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id     bigint NOT NULL REFERENCES tenants,
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  name          text NOT NULL,
  password_hash text NOT NULL,
  role          text NOT NULL CHECK (role IN ('admin', 'despacho', 'solo_lectura')),
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON users (tenant_id);

CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY,               -- sha256(token)
  user_id    bigint NOT NULL REFERENCES users ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON sessions (user_id);

-- +goose StatementBegin
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'fleet_api') THEN
    CREATE ROLE fleet_api NOLOGIN NOBYPASSRLS;
  END IF;
END $$;
-- +goose StatementEnd
GRANT fleet_api TO CURRENT_USER;
GRANT SELECT ON tenants, gps_devices TO fleet_api;

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON tenants
  USING (id = current_setting('app.tenant_id')::bigint);
ALTER TABLE gps_devices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON gps_devices
  USING (tenant_id = current_setting('app.tenant_id')::bigint);

-- +goose Down
DROP POLICY tenant_isolation ON gps_devices;
ALTER TABLE gps_devices DISABLE ROW LEVEL SECURITY;
DROP POLICY tenant_isolation ON tenants;
ALTER TABLE tenants DISABLE ROW LEVEL SECURITY;
REVOKE ALL ON tenants, gps_devices FROM fleet_api;
DROP ROLE fleet_api;
DROP TABLE sessions;
DROP TABLE users;
```

`users` y `sessions` no llevan RLS: son tablas de autenticación que se consultan
antes de conocer el tenant (por correo o por hash de token), solo desde `store.go`
como `fleet_rabbit`. `positions` no recibe política aquí porque `api` no la lee; la
feature que la lea añade su política y su `GRANT`.

## Tablas y dueño

| Tabla | Dueño (escribe) | Lectores |
|---|---|---|
| `users` | api | — |
| `sessions` | api | realtime (#7, solo lectura) |
| `tenants`, `gps_devices` | api (sin cambio) | ingest |

Sin mensajes nuevos en `pkg/contracts`.

## Firmas nuevas

`internal/api/store.go`:

```go
var ErrNotFound = errors.New("not found")

type User struct {
	ID           int64
	TenantID     int64
	TenantName   string
	Email        string
	Name         string
	Role         string
	PasswordHash string // only filled by UserByEmail
}

type Session struct {
	User      User
	ExpiresAt time.Time
}

type Device struct {
	ID        int64     `json:"id"`
	IMEI      string    `json:"imei"`
	Protocol  string    `json:"protocol"`
	CreatedAt time.Time `json:"created_at"`
}

type Store interface {
	UserByEmail(ctx context.Context, email string) (User, error)          // ErrNotFound
	CreateSession(ctx context.Context, userID int64, tokenHash []byte, expiresAt time.Time) error
	Session(ctx context.Context, tokenHash []byte) (Session, error)        // ErrNotFound
	DeleteSession(ctx context.Context, tokenHash []byte) error
	Device(ctx context.Context, tenantID, id int64) (Device, error)        // ErrNotFound
}

func NewPGStore(db *pgxpool.Pool) Store
// withTenant runs fn in a tx with SET LOCAL ROLE fleet_api and app.tenant_id set.
func (s *pgStore) withTenant(ctx context.Context, tenantID int64, fn func(pgx.Tx) error) error
```

SQL (todo parametrizado):

- `UserByEmail`: `SELECT u.id, u.tenant_id, t.name, u.email, u.name, u.role, u.password_hash FROM users u JOIN tenants t ON t.id = u.tenant_id WHERE u.email = $1`
- `CreateSession`: en una tx, `DELETE FROM sessions WHERE user_id = $1 AND expires_at < now()`
  (limpieza de las vencidas de ese usuario, para que la tabla no crezca sin límite)
  e `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`.
- `Session`: `SELECT … FROM sessions s JOIN users u ON u.id = s.user_id JOIN tenants t ON t.id = u.tenant_id WHERE s.token_hash = $1`
- `DeleteSession`: `DELETE FROM sessions WHERE token_hash = $1` (sin error si no existía).
- `Device` (vía `withTenant`): `SELECT id, imei, protocol, created_at FROM gps_devices WHERE tenant_id = $1 AND id = $2`.

`internal/api/api.go`:

```go
const sessionTTL = 12 * time.Hour

type Server struct {
	store   Store
	now     func() time.Time // injectable for tests
	limiter *loginLimiter
	dummy   []byte           // bcrypt hash (cost 12) compared when the email doesn't exist
}

func New(st Store) *Server
func (s *Server) Handler() http.Handler   // http.ServeMux with Go 1.22+ patterns

func (s *Server) login(w http.ResponseWriter, r *http.Request)
func (s *Server) logout(w http.ResponseWriter, r *http.Request)
func (s *Server) me(w http.ResponseWriter, r *http.Request)
func (s *Server) device(w http.ResponseWriter, r *http.Request)
// auth wraps protected handlers: Bearer -> sha256 -> store.Session -> expiry check -> ctx.
func (s *Server) auth(next http.HandlerFunc) http.HandlerFunc
func sessionFrom(ctx context.Context) Session
func writeError(w http.ResponseWriter, status int, code, message string)
func clientIP(r *http.Request) string

// loginLimiter: map[ip]{failures int; windowStart time.Time} + sync.Mutex.
// shortcut: in-memory per replica (2 replicas = 2x the limit), move to Valkey when it matters.
type loginLimiter struct{ … }
func (l *loginLimiter) blocked(ip string, now time.Time) (retryAfter time.Duration, ok bool)
func (l *loginLimiter) fail(ip string, now time.Time)
```

- `fail` abre la ventana con el primer fallo; `blocked` devuelve bloqueado si
  `failures >= 10` y `now < windowStart+15m`. Cuando el mapa pasa de 10.000 entradas,
  `fail` borra las de ventana vencida antes de insertar (memoria acotada).
- El login correcto no suma ni resetea el contador.
- `device` hace `strconv.ParseInt(r.PathValue("id"))`; id no numérico → 404
  `no_encontrado`.
- `ErrNotFound` del store → 404; cualquier otro error → `slog.Error(..., "err", err)`
  + 500 `error_interno`.

`cmd/api/main.go`: como `cmd/ingest`: `signal.NotifyContext`, `pgxpool.New` +
`Ping` (error → exit 1), `http.Server{Addr: ":8080", Handler: api.New(api.NewPGStore(db)).Handler(), ReadHeaderTimeout: 5s, ReadTimeout: 10s, WriteTimeout: 30s, IdleTimeout: 60s}`,
`ListenAndServe` en goroutine y `Shutdown` con 10 s al cancelar el contexto.

## Contrato HTTP (lo consume `web` #8)

Base: `/api/v1`. Todo JSON en UTF-8, claves snake_case, fechas RFC 3339 en UTC.
Rutas protegidas: cabecera `Authorization: Bearer <token>`.

Objeto `user` (login y `/me`):

```json
{"id": 7, "email": "ana@ejemplo.do", "name": "Ana Pérez", "role": "despacho",
 "tenant": {"id": 1, "name": "Transportes del Cibao"}}
```

`role` ∈ `admin | despacho | solo_lectura`.

| Método y ruta | Auth | Cuerpo | Éxito |
|---|---|---|---|
| `POST /api/v1/auth/login` | no | `{"email": "...", "password": "..."}` (máx. 4 KiB) | 200 `{"token": "<43 chars>", "expires_at": "2026-11-30T22:00:00Z", "user": {…}}` |
| `POST /api/v1/auth/logout` | sí | — | 204 sin cuerpo |
| `GET /api/v1/me` | sí | — | 200 `{…user}` |
| `GET /api/v1/devices/{id}` | sí | — | 200 `{"id": 3, "imei": "864893045120", "protocol": "osmand", "created_at": "…"}` |

Errores: siempre `{"code": "<code>", "message": "<texto>"}`.

| HTTP | `code` | `message` | Cuándo |
|---|---|---|---|
| 400 | `solicitud_invalida` | `Faltan el correo o la contraseña. Escribe ambos e inténtalo de nuevo.` | JSON inválido, campo vacío o cuerpo > 4 KiB |
| 401 | `credenciales_invalidas` | `El correo o la contraseña no son correctos. Revísalos e inténtalo de nuevo.` | login fallido (correo inexistente o contraseña mala) |
| 401 | `sesion_invalida` | `No tienes una sesión activa. Inicia sesión para continuar.` | sin token, token desconocido o ya cerrado |
| 401 | `sesion_vencida` | `Tu sesión venció. Inicia sesión de nuevo para continuar.` | token vencido |
| 404 | `no_encontrado` | `No encontramos ese recurso. Verifica el enlace o vuelve a la lista.` | id inexistente, no numérico o de otro tenant |
| 429 | `demasiados_intentos` | `Demasiados intentos fallidos desde tu conexión. Espera unos minutos e inténtalo de nuevo.` | rate limit; cabecera `Retry-After: <segundos>` |
| 500 | `error_interno` | `Ocurrió un error inesperado. Inténtalo de nuevo en unos minutos; si sigue, avisa al administrador.` | cualquier otro error |

Para el frontend: ante cualquier 401 en una ruta protegida, borrar el token y llevar
al login. El token dura 12 h absolutas (sin renovación).
Rutas no registradas y método incorrecto los responde `http.ServeMux` (404/405 en
texto plano); no forman parte del contrato.

## `deploy/compose.yml`

```yaml
  api:
    <<: *go
    build: { context: ../services, args: { SERVICE: api } }
    depends_on:
      migrate: { condition: service_completed_successfully }
    deploy: { replicas: 1, resources: { limits: { memory: 128m } } }
```

Sin `ports`: solo se expone por el dominio de Traefik en Dokploy (C15). Sin
variables nuevas (usa `DATABASE_URL` del ancla `x-go`; `AMQP_URL` sobra pero viene
del ancla). Local: `docker run --rm --network fleet-rabbit_default curlimages/curl …http://api:8080/api/v1/…`.

## Alta de usuarios (sin código)

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
INSERT INTO users (tenant_id, email, name, password_hash, role)
VALUES (1, 'ana@ejemplo.do', 'Ana Pérez', crypt('<contraseña>', gen_salt('bf', 12)), 'admin');
```

## Descartado (YAGNI)

- CRUD de usuarios, cambio y recuperación de contraseña: se siembran por SQL hasta
  que una feature lo pida.
- Middleware de autorización por rol: no hay endpoint de escritura todavía; llega con
  el primero (#6). El rol ya viaja en la sesión.
- Renovación deslizante del token / refresh token: 12 h absolutas.
- Rate limit por correo (permite bloquear cuentas ajenas) y en Valkey.
- Caché de sesiones: una query por PK por request es barata a esta escala.
- Healthcheck HTTP (`distroless` no trae `wget`), CORS (mismo origen detrás de
  Traefik), variables `ADDR`/`SESSION_TTL` (constantes).
- Listado de equipos: llega con el CRUD de #6; aquí solo `GET /devices/{id}` para
  ejercer el aislamiento.
