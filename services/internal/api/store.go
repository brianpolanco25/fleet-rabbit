package api

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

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
	UserByEmail(ctx context.Context, email string) (User, error) // ErrNotFound
	CreateSession(ctx context.Context, userID int64, tokenHash []byte, expiresAt time.Time) error
	Session(ctx context.Context, tokenHash []byte) (Session, error) // ErrNotFound
	DeleteSession(ctx context.Context, tokenHash []byte) error
	Device(ctx context.Context, tenantID, id int64) (Device, error) // ErrNotFound
}

type pgStore struct{ db *pgxpool.Pool }

func NewPGStore(db *pgxpool.Pool) Store { return &pgStore{db} }

func notFound(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

func (s *pgStore) UserByEmail(ctx context.Context, email string) (User, error) {
	var u User
	err := s.db.QueryRow(ctx, `SELECT u.id, u.tenant_id, t.name, u.email, u.name, u.role, u.password_hash
		FROM users u JOIN tenants t ON t.id = u.tenant_id WHERE u.email = $1`, email).
		Scan(&u.ID, &u.TenantID, &u.TenantName, &u.Email, &u.Name, &u.Role, &u.PasswordHash)
	return u, notFound(err)
}

func (s *pgStore) CreateSession(ctx context.Context, userID int64, tokenHash []byte, expiresAt time.Time) error {
	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	// Drop this user's expired sessions so the table doesn't grow forever.
	if _, err := tx.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1 AND expires_at < now()`, userID); err != nil {
		return err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)`,
		tokenHash, userID, expiresAt); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

func (s *pgStore) Session(ctx context.Context, tokenHash []byte) (Session, error) {
	var ss Session
	u := &ss.User
	err := s.db.QueryRow(ctx, `SELECT s.expires_at, u.id, u.tenant_id, t.name, u.email, u.name, u.role
		FROM sessions s JOIN users u ON u.id = s.user_id JOIN tenants t ON t.id = u.tenant_id
		WHERE s.token_hash = $1`, tokenHash).
		Scan(&ss.ExpiresAt, &u.ID, &u.TenantID, &u.TenantName, &u.Email, &u.Name, &u.Role)
	return ss, notFound(err)
}

func (s *pgStore) DeleteSession(ctx context.Context, tokenHash []byte) error {
	_, err := s.db.Exec(ctx, `DELETE FROM sessions WHERE token_hash = $1`, tokenHash)
	return err
}

func (s *pgStore) Device(ctx context.Context, tenantID, id int64) (Device, error) {
	var d Device
	err := s.withTenant(ctx, tenantID, func(tx pgx.Tx) error {
		return tx.QueryRow(ctx, `SELECT id, imei, protocol, created_at FROM gps_devices WHERE tenant_id = $1 AND id = $2`,
			tenantID, id).Scan(&d.ID, &d.IMEI, &d.Protocol, &d.CreatedAt)
	})
	return d, notFound(err)
}

// withTenant runs fn in a tx with SET LOCAL ROLE fleet_api and app.tenant_id set (RLS second barrier).
func (s *pgStore) withTenant(ctx context.Context, tenantID int64, fn func(pgx.Tx) error) error {
	tx, err := s.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	if _, err := tx.Exec(ctx, `SET LOCAL ROLE fleet_api`); err != nil {
		return fmt.Errorf("set role: %w", err)
	}
	if _, err := tx.Exec(ctx, `SELECT set_config('app.tenant_id', $1, true)`, fmt.Sprint(tenantID)); err != nil {
		return fmt.Errorf("set tenant: %w", err)
	}
	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
