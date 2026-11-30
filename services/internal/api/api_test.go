package api

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"golang.org/x/crypto/bcrypt"
)

type fakeStore struct {
	users    map[string]User // by email
	sessions map[string]Session
	devices  map[int64]struct {
		tenant int64
		d      Device
	}
	err error
}

func (f *fakeStore) UserByEmail(_ context.Context, email string) (User, error) {
	if f.err != nil {
		return User{}, f.err
	}
	u, ok := f.users[email]
	if !ok {
		return User{}, ErrNotFound
	}
	return u, nil
}
func (f *fakeStore) CreateSession(_ context.Context, uid int64, h []byte, exp time.Time) error {
	for _, u := range f.users {
		if u.ID == uid {
			f.sessions[string(h)] = Session{User: u, ExpiresAt: exp}
		}
	}
	return nil
}
func (f *fakeStore) Session(_ context.Context, h []byte) (Session, error) {
	if f.err != nil {
		return Session{}, f.err
	}
	s, ok := f.sessions[string(h)]
	if !ok {
		return Session{}, ErrNotFound
	}
	return s, nil
}
func (f *fakeStore) DeleteSession(_ context.Context, h []byte) error {
	delete(f.sessions, string(h))
	return nil
}
func (f *fakeStore) Device(_ context.Context, tenantID, id int64) (Device, error) {
	e, ok := f.devices[id]
	if !ok || e.tenant != tenantID {
		return Device{}, ErrNotFound
	}
	return e.d, nil
}

const pw = "s3cret-pass"

func newTestServer(t *testing.T) (*Server, *fakeStore, *time.Time) {
	t.Helper()
	hash, _ := bcrypt.GenerateFromPassword([]byte(pw), bcrypt.MinCost)
	fs := &fakeStore{
		users: map[string]User{
			"ana@ejemplo.do": {ID: 1, TenantID: 1, TenantName: "A", Email: "ana@ejemplo.do", Name: "Ana", Role: "despacho", PasswordHash: string(hash)},
		},
		sessions: map[string]Session{},
		devices: map[int64]struct {
			tenant int64
			d      Device
		}{
			10: {1, Device{ID: 10, IMEI: "111", Protocol: "osmand"}},
			20: {2, Device{ID: 20, IMEI: "222", Protocol: "gt06"}},
		},
	}
	s := New(fs)
	s.dummy, _ = bcrypt.GenerateFromPassword([]byte("x"), bcrypt.MinCost)
	now := time.Date(2026, 11, 30, 10, 0, 0, 0, time.UTC)
	s.now = func() time.Time { return now }
	return s, fs, &now
}

func do(s *Server, method, path, body, token, ip string) *httptest.ResponseRecorder {
	r := httptest.NewRequest(method, path, strings.NewReader(body))
	if token != "" {
		r.Header.Set("Authorization", "Bearer "+token)
	}
	if ip != "" {
		r.Header.Set("X-Forwarded-For", ip)
	}
	w := httptest.NewRecorder()
	s.Handler().ServeHTTP(w, r)
	return w
}

func loginBody(email, p string) string {
	b, _ := json.Marshal(map[string]string{"email": email, "password": p})
	return string(b)
}

func login(t *testing.T, s *Server) (token string, resp map[string]any) {
	t.Helper()
	w := do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", pw), "", "")
	if w.Code != 200 {
		t.Fatalf("login: %d %s", w.Code, w.Body)
	}
	json.Unmarshal(w.Body.Bytes(), &resp)
	return resp["token"].(string), resp
}

func wantErr(t *testing.T, w *httptest.ResponseRecorder, status int, code string) {
	t.Helper()
	if w.Code != status {
		t.Fatalf("status %d, want %d: %s", w.Code, status, w.Body)
	}
	if ct := w.Header().Get("Content-Type"); ct != "application/json" {
		t.Fatalf("content-type %q", ct)
	}
	var e map[string]string
	if err := json.Unmarshal(w.Body.Bytes(), &e); err != nil || e["code"] != code || e["message"] == "" || len(e) != 2 {
		t.Fatalf("body %s, want code %s", w.Body, code)
	}
}

func TestLoginOK(t *testing.T) {
	s, fs, _ := newTestServer(t)
	token, resp := login(t, s)
	if len(token) != 43 {
		t.Fatalf("token len %d", len(token))
	}
	u := resp["user"].(map[string]any)
	if u["role"] != "despacho" || u["tenant"].(map[string]any)["name"] != "A" {
		t.Fatalf("user %v", u)
	}
	if resp["expires_at"] != "2026-11-30T22:00:00Z" {
		t.Fatalf("expires_at %v", resp["expires_at"])
	}
	h := sha256.Sum256([]byte(token))
	if _, ok := fs.sessions[string(h[:])]; !ok {
		t.Fatal("sha256(token) not stored")
	}
	if _, ok := fs.sessions[token]; ok {
		t.Fatal("raw token stored")
	}
}

func TestLoginEmailNormalized(t *testing.T) {
	s, _, _ := newTestServer(t)
	if w := do(s, "POST", "/api/v1/auth/login", loginBody("  ANA@Ejemplo.DO ", pw), "", ""); w.Code != 200 {
		t.Fatalf("%d %s", w.Code, w.Body)
	}
}

func TestLoginBadCredentialsIdentical(t *testing.T) {
	s, _, _ := newTestServer(t)
	a := do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", "mala"), "", "")
	b := do(s, "POST", "/api/v1/auth/login", loginBody("nadie@ejemplo.do", "mala"), "", "")
	wantErr(t, a, 401, "credenciales_invalidas")
	wantErr(t, b, 401, "credenciales_invalidas")
	if a.Body.String() != b.Body.String() {
		t.Fatal("bodies differ")
	}
}

func TestLoginBadRequest(t *testing.T) {
	s, _, _ := newTestServer(t)
	big := `{"email":"a@b.c","password":"` + strings.Repeat("x", 5000) + `"}`
	for _, body := range []string{`{`, loginBody("", pw), loginBody("ana@ejemplo.do", ""), big} {
		wantErr(t, do(s, "POST", "/api/v1/auth/login", body, "", ""), 400, "solicitud_invalida")
	}
}

func TestMeInvalidSession(t *testing.T) {
	s, _, _ := newTestServer(t)
	wantErr(t, do(s, "GET", "/api/v1/me", "", "", ""), 401, "sesion_invalida")
	wantErr(t, do(s, "GET", "/api/v1/me", "", "desconocido", ""), 401, "sesion_invalida")
}

func TestExpiredSession(t *testing.T) {
	s, fs, now := newTestServer(t)
	token, _ := login(t, s)
	*now = now.Add(sessionTTL + time.Second)
	wantErr(t, do(s, "GET", "/api/v1/me", "", token, ""), 401, "sesion_vencida")
	if len(fs.sessions) != 0 {
		t.Fatal("expired session not deleted")
	}
}

func TestLogoutAndMe(t *testing.T) {
	s, _, _ := newTestServer(t)
	token, resp := login(t, s)
	w := do(s, "GET", "/api/v1/me", "", token, "")
	var me map[string]any
	json.Unmarshal(w.Body.Bytes(), &me)
	if w.Code != 200 || !jsonEq(me, resp["user"]) {
		t.Fatalf("me %d %s", w.Code, w.Body)
	}
	if w := do(s, "POST", "/api/v1/auth/logout", "", token, ""); w.Code != 204 {
		t.Fatalf("logout %d", w.Code)
	}
	wantErr(t, do(s, "GET", "/api/v1/me", "", token, ""), 401, "sesion_invalida")
}

func jsonEq(a, b any) bool {
	x, _ := json.Marshal(a)
	y, _ := json.Marshal(b)
	return bytes.Equal(x, y)
}

func TestTenantIsolation(t *testing.T) {
	s, _, _ := newTestServer(t)
	token, _ := login(t, s)
	if w := do(s, "GET", "/api/v1/devices/10", "", token, ""); w.Code != 200 || !strings.Contains(w.Body.String(), `"imei":"111"`) {
		t.Fatalf("own device %d %s", w.Code, w.Body)
	}
	cross := do(s, "GET", "/api/v1/devices/20", "", token, "")
	missing := do(s, "GET", "/api/v1/devices/999", "", token, "")
	wantErr(t, cross, 404, "no_encontrado")
	wantErr(t, missing, 404, "no_encontrado")
	if cross.Body.String() != missing.Body.String() {
		t.Fatal("bodies differ")
	}
	wantErr(t, do(s, "GET", "/api/v1/devices/abc", "", token, ""), 404, "no_encontrado")
}

func TestRateLimit(t *testing.T) {
	s, _, now := newTestServer(t)
	for i := 0; i < 10; i++ {
		wantErr(t, do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", "mala"), "", "9.9.9.9"), 401, "credenciales_invalidas")
	}
	w := do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", pw), "", "9.9.9.9")
	wantErr(t, w, 429, "demasiados_intentos")
	if w.Header().Get("Retry-After") == "" {
		t.Fatal("no Retry-After")
	}
	if w := do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", pw), "", "8.8.8.8"); w.Code != 200 {
		t.Fatalf("other ip affected: %d", w.Code)
	}
	*now = now.Add(failWindow + time.Second)
	if w := do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", pw), "", "9.9.9.9"); w.Code != 200 {
		t.Fatalf("after window: %d", w.Code)
	}
}

func TestClientIP(t *testing.T) {
	r := httptest.NewRequest("GET", "/", nil)
	r.RemoteAddr = "3.3.3.3:1234"
	if got := clientIP(r); got != "3.3.3.3" {
		t.Fatal(got)
	}
	r.Header.Set("X-Forwarded-For", "1.1.1.1, 2.2.2.2")
	if got := clientIP(r); got != "2.2.2.2" {
		t.Fatal(got)
	}
}

func TestInternalError(t *testing.T) {
	s, fs, _ := newTestServer(t)
	fs.err = errors.New("boom secreto")
	w := do(s, "POST", "/api/v1/auth/login", loginBody("ana@ejemplo.do", pw), "", "")
	wantErr(t, w, 500, "error_interno")
	if strings.Contains(w.Body.String(), "boom") {
		t.Fatal("leaks error")
	}
}

func TestNoHashLeak(t *testing.T) {
	s, fs, _ := newTestServer(t)
	token, resp := login(t, s)
	hash := fs.users["ana@ejemplo.do"].PasswordHash
	me := do(s, "GET", "/api/v1/me", "", token, "")
	b, _ := json.Marshal(resp)
	for _, out := range []string{string(b), me.Body.String()} {
		if strings.Contains(out, hash) || strings.Contains(out, "password") {
			t.Fatalf("leak: %s", out)
		}
	}
}
