package main

import (
	"database/sql"
	"log/slog"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"

	"github.com/brianpolanco25/fleet-rabbit/services/migrations"
)

func main() {
	db, err := sql.Open("pgx", os.Getenv("DATABASE_URL"))
	if err == nil {
		goose.SetBaseFS(migrations.FS)
		if err = goose.SetDialect("postgres"); err == nil {
			err = goose.Up(db, ".")
		}
	}
	if err != nil {
		slog.Error("migrate failed", "err", err)
		os.Exit(1)
	}
}
