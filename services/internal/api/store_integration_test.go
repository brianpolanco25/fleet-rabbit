//go:build integration

package api

import (
	"context"
	"os"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestStoreIntegration(t *testing.T) {
	ctx := context.Background()
	db, err := pgxpool.New(ctx, os.Getenv("TEST_DATABASE_URL"))
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	s := &pgStore{db}

	var tA, tB, dA, dB int64
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	suffix := time.Now().Format("150405.000000")
	must(db.QueryRow(ctx, `INSERT INTO tenants (name) VALUES ('A') RETURNING id`).Scan(&tA))
	must(db.QueryRow(ctx, `INSERT INTO tenants (name) VALUES ('B') RETURNING id`).Scan(&tB))
	must(db.QueryRow(ctx, `INSERT INTO gps_devices (tenant_id, imei, protocol) VALUES ($1, 'itA'||$2, 'osmand') RETURNING id`, tA, suffix).Scan(&dA))
	must(db.QueryRow(ctx, `INSERT INTO gps_devices (tenant_id, imei, protocol) VALUES ($1, 'itB'||$2, 'osmand') RETURNING id`, tB, suffix).Scan(&dB))

	if _, err := s.Device(ctx, tA, dB); err != ErrNotFound {
		t.Fatalf("cross-tenant: %v", err)
	}
	if d, err := s.Device(ctx, tA, dA); err != nil || d.ID != dA {
		t.Fatalf("own: %v", err)
	}

	// RLS: without WHERE, only the tenant's rows come back.
	must(s.withTenant(ctx, tA, func(tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `SELECT tenant_id FROM gps_devices`)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var id int64
			rows.Scan(&id)
			if id != tA {
				t.Errorf("RLS leak: saw tenant %d", id)
			}
		}
		return rows.Err()
	}))

	// Fail-closed: role set but no app.tenant_id.
	tx, err := db.Begin(ctx)
	must(err)
	_, err = tx.Exec(ctx, `SET LOCAL ROLE fleet_api`)
	must(err)
	rows, err := tx.Query(ctx, `SELECT id FROM gps_devices`)
	if err == nil {
		for rows.Next() {
		}
		err = rows.Err() // pgx reports server errors lazily
	}
	if err == nil {
		t.Error("query without app.tenant_id should fail")
	}
	tx.Rollback(ctx)

	// Owner is not affected by RLS (ingest intact).
	var n int
	must(db.QueryRow(ctx, `SELECT count(*) FROM gps_devices WHERE id IN ($1, $2)`, dA, dB).Scan(&n))
	if n != 2 {
		t.Errorf("owner sees %d, want 2", n)
	}

	// CHECK constraints.
	if _, err := db.Exec(ctx, `INSERT INTO users (tenant_id, email, name, password_hash, role) VALUES ($1, 'x'||$2||'@e.do', 'X', 'h', 'jefe')`, tA, suffix); err == nil {
		t.Error("role jefe accepted")
	}
	if _, err := db.Exec(ctx, `INSERT INTO users (tenant_id, email, name, password_hash, role) VALUES ($1, 'X'||$2||'@E.DO', 'X', 'h', 'admin')`, tA, suffix); err == nil {
		t.Error("uppercase email accepted")
	}

	// Session cycle.
	var uid int64
	email := "it" + suffix + "@e.do"
	must(db.QueryRow(ctx, `INSERT INTO users (tenant_id, email, name, password_hash, role) VALUES ($1, $2, 'It', 'h', 'admin') RETURNING id`, tA, email).Scan(&uid))
	u, err := s.UserByEmail(ctx, email)
	if err != nil || u.ID != uid || u.TenantName != "A" {
		t.Fatalf("UserByEmail: %v %+v", err, u)
	}
	h := []byte("integration-token-hash-" + suffix)
	must(s.CreateSession(ctx, uid, h, time.Now().Add(time.Hour)))
	ss, err := s.Session(ctx, h)
	if err != nil || ss.User.ID != uid || ss.User.TenantID != tA {
		t.Fatalf("Session: %v %+v", err, ss)
	}
	must(s.DeleteSession(ctx, h))
	if _, err := s.Session(ctx, h); err != ErrNotFound {
		t.Fatalf("after delete: %v", err)
	}
}
