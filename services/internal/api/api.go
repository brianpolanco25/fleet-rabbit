package api

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"strconv"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/bcrypt"
)

const (
	sessionTTL  = 12 * time.Hour
	maxFails    = 10
	failWindow  = 15 * time.Minute
	maxLimiter  = 10000
	maxBodySize = 4 << 10
)

type Server struct {
	store   Store
	now     func() time.Time // injectable for tests
	limiter *loginLimiter
	dummy   []byte // bcrypt hash compared when the email doesn't exist (constant-ish login time)
}

func New(st Store) *Server {
	dummy, _ := bcrypt.GenerateFromPassword([]byte("dummy"), 12)
	return &Server{store: st, now: time.Now, limiter: &loginLimiter{m: map[string]*ipFails{}}, dummy: dummy}
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/auth/login", s.login)
	mux.HandleFunc("POST /api/v1/auth/logout", s.auth(s.logout))
	mux.HandleFunc("GET /api/v1/me", s.auth(s.me))
	mux.HandleFunc("GET /api/v1/devices/{id}", s.auth(s.device))
	return mux
}

type ctxKey struct{}

func sessionFrom(ctx context.Context) Session { s, _ := ctx.Value(ctxKey{}).(Session); return s }

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, code, message string) {
	writeJSON(w, status, map[string]string{"code": code, "message": message})
}

func internalError(w http.ResponseWriter, err error) {
	slog.Error("api error", "err", err)
	writeError(w, http.StatusInternalServerError, "error_interno",
		"Ocurrió un error inesperado. Inténtalo de nuevo en unos minutos; si sigue, avisa al administrador.")
}

func notFoundError(w http.ResponseWriter) {
	writeError(w, http.StatusNotFound, "no_encontrado", "No encontramos ese recurso. Verifica el enlace o vuelve a la lista.")
}

func hashToken(token string) []byte { h := sha256.Sum256([]byte(token)); return h[:] }

func userJSON(u User) map[string]any {
	return map[string]any{"id": u.ID, "email": u.Email, "name": u.Name, "role": u.Role,
		"tenant": map[string]any{"id": u.TenantID, "name": u.TenantName}}
}

func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	now := s.now()
	ip := clientIP(r)
	if retry, blocked := s.limiter.blocked(ip, now); blocked {
		w.Header().Set("Retry-After", strconv.Itoa(int(retry.Seconds())+1))
		writeError(w, http.StatusTooManyRequests, "demasiados_intentos",
			"Demasiados intentos fallidos desde tu conexión. Espera unos minutos e inténtalo de nuevo.")
		return
	}
	var body struct{ Email, Password string }
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBodySize)).Decode(&body); err != nil ||
		body.Email == "" || body.Password == "" {
		writeError(w, http.StatusBadRequest, "solicitud_invalida",
			"Faltan el correo o la contraseña. Escribe ambos e inténtalo de nuevo.")
		return
	}
	u, err := s.store.UserByEmail(r.Context(), strings.ToLower(strings.TrimSpace(body.Email)))
	if err != nil && !errors.Is(err, ErrNotFound) {
		internalError(w, err)
		return
	}
	hash := []byte(u.PasswordHash)
	if err != nil {
		hash = s.dummy
	}
	if bcrypt.CompareHashAndPassword(hash, []byte(body.Password)) != nil || err != nil {
		s.limiter.fail(ip, now)
		writeError(w, http.StatusUnauthorized, "credenciales_invalidas",
			"El correo o la contraseña no son correctos. Revísalos e inténtalo de nuevo.")
		return
	}
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		internalError(w, err)
		return
	}
	token := base64.RawURLEncoding.EncodeToString(raw)
	exp := now.Add(sessionTTL)
	if err := s.store.CreateSession(r.Context(), u.ID, hashToken(token), exp); err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"token": token, "expires_at": exp.UTC().Format(time.RFC3339), "user": userJSON(u)})
}

// auth: Bearer -> sha256 -> store.Session -> expiry check -> ctx.
func (s *Server) auth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		token, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok || token == "" {
			invalidSession(w)
			return
		}
		h := hashToken(token)
		ss, err := s.store.Session(r.Context(), h)
		if errors.Is(err, ErrNotFound) {
			invalidSession(w)
			return
		}
		if err != nil {
			internalError(w, err)
			return
		}
		if !s.now().Before(ss.ExpiresAt) {
			if err := s.store.DeleteSession(r.Context(), h); err != nil {
				slog.Error("delete expired session", "err", err)
			}
			writeError(w, http.StatusUnauthorized, "sesion_vencida", "Tu sesión venció. Inicia sesión de nuevo para continuar.")
			return
		}
		ctx := context.WithValue(r.Context(), ctxKey{}, ss)
		next(w, r.WithContext(ctx))
	}
}

func invalidSession(w http.ResponseWriter) {
	writeError(w, http.StatusUnauthorized, "sesion_invalida", "No tienes una sesión activa. Inicia sesión para continuar.")
}

func (s *Server) logout(w http.ResponseWriter, r *http.Request) {
	token := strings.TrimPrefix(r.Header.Get("Authorization"), "Bearer ")
	if err := s.store.DeleteSession(r.Context(), hashToken(token)); err != nil {
		internalError(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) me(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, userJSON(sessionFrom(r.Context()).User))
}

func (s *Server) device(w http.ResponseWriter, r *http.Request) {
	id, err := strconv.ParseInt(r.PathValue("id"), 10, 64)
	if err != nil {
		notFoundError(w)
		return
	}
	// Tenant comes only from the session (R12).
	d, err := s.store.Device(r.Context(), sessionFrom(r.Context()).User.TenantID, id)
	if errors.Is(err, ErrNotFound) {
		notFoundError(w)
		return
	}
	if err != nil {
		internalError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, d)
}

// clientIP takes the last X-Forwarded-For entry (the one Traefik appends), else RemoteAddr's host.
func clientIP(r *http.Request) string {
	if xff := r.Header.Get("X-Forwarded-For"); xff != "" {
		parts := strings.Split(xff, ",")
		return strings.TrimSpace(parts[len(parts)-1])
	}
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return r.RemoteAddr
	}
	return host
}

type ipFails struct {
	failures    int
	windowStart time.Time
}

// shortcut: in-memory per replica (2 replicas = 2x the limit), move to Valkey when it matters.
type loginLimiter struct {
	mu sync.Mutex
	m  map[string]*ipFails
}

func (l *loginLimiter) blocked(ip string, now time.Time) (time.Duration, bool) {
	l.mu.Lock()
	defer l.mu.Unlock()
	f := l.m[ip]
	if f == nil || f.failures < maxFails || !now.Before(f.windowStart.Add(failWindow)) {
		return 0, false
	}
	return f.windowStart.Add(failWindow).Sub(now), true
}

func (l *loginLimiter) fail(ip string, now time.Time) {
	l.mu.Lock()
	defer l.mu.Unlock()
	f := l.m[ip]
	if f != nil && !now.Before(f.windowStart.Add(failWindow)) {
		f = nil // window expired: start a new one
	}
	if f == nil {
		if len(l.m) > maxLimiter {
			for k, v := range l.m {
				if !now.Before(v.windowStart.Add(failWindow)) {
					delete(l.m, k)
				}
			}
		}
		f = &ipFails{windowStart: now}
		l.m[ip] = f
	}
	f.failures++
}
