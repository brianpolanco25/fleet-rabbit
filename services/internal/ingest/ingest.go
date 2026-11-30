// Package ingest persists GPS positions from the queue into TimescaleDB in batches.
package ingest

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	amqp "github.com/rabbitmq/amqp091-go"

	"github.com/brianpolanco25/fleet-rabbit/services/pkg/contracts"
)

const (
	Queue      = "ingest.positions"
	batchSize  = 500
	flushEvery = time.Second
)

type deviceRef struct{ id, tenantID int64 }

type Ingester struct {
	db      *pgxpool.Pool
	devices map[string]deviceRef // IMEI -> device; shortcut: never evicts, a device moved to another tenant needs a restart
}

func New(db *pgxpool.Pool) *Ingester { return &Ingester{db: db, devices: map[string]deviceRef{}} }

// Setup declares the exchange (same args as Traccar) and our durable quorum queue.
func Setup(ch *amqp.Channel) error {
	if err := ch.ExchangeDeclare(contracts.ExchangeGPS, "topic", true, false, false, false, nil); err != nil {
		return err
	}
	if _, err := ch.QueueDeclare(Queue, true, false, false, false, amqp.Table{"x-queue-type": "quorum"}); err != nil {
		return err
	}
	if err := ch.QueueBind(Queue, contracts.RoutingPositions, contracts.ExchangeGPS, false, nil); err != nil {
		return err
	}
	return ch.Qos(batchSize*2, 0, false)
}

// Run consumes until ctx ends or the channel closes. Messages are acked only after their batch commits.
func (in *Ingester) Run(ctx context.Context, ch *amqp.Channel) error {
	msgs, err := ch.ConsumeWithContext(ctx, Queue, "ingest", false, false, false, false, nil)
	if err != nil {
		return err
	}
	tick := time.NewTicker(flushEvery)
	defer tick.Stop()
	var rows []row
	var last *amqp.Delivery

	flush := func() error {
		if last == nil {
			return nil
		}
		if err := in.write(ctx, rows); err != nil {
			_ = last.Nack(true, true) // requeue the whole batch; inserts are idempotent
			return err
		}
		if err := last.Ack(true); err != nil {
			return err
		}
		rows, last = rows[:0], nil
		return nil
	}

	for {
		select {
		case <-ctx.Done():
			return flush()
		case <-tick.C:
			if err := flush(); err != nil {
				slog.Error("flush failed", "err", err)
				time.Sleep(2 * time.Second)
			}
		case d, ok := <-msgs:
			if !ok {
				return errors.Join(errors.New("amqp channel closed"), flush())
			}
			if r, err := parse(d.Body); err != nil {
				slog.Warn("dropping bad message", "err", err)
			} else {
				rows = append(rows, r)
			}
			last = &d
			if len(rows) >= batchSize {
				if err := flush(); err != nil {
					slog.Error("flush failed", "err", err)
					time.Sleep(2 * time.Second)
				}
			}
		}
	}
}

func (in *Ingester) write(ctx context.Context, rows []row) error {
	if len(rows) == 0 {
		return nil
	}
	if err := in.resolve(ctx, rows); err != nil {
		return err
	}
	data := make([][]any, 0, len(rows))
	for _, r := range rows {
		ref, ok := in.devices[r.imei]
		if !ok {
			slog.Warn("unknown device, position dropped", "imei", r.imei)
			continue
		}
		data = append(data, []any{ref.tenantID, ref.id, r.time, r.receivedAt, r.lat, r.lon, r.speedKmh, r.course, r.altitude, r.valid, r.ignition, r.attributes})
	}
	if len(data) == 0 {
		return nil
	}
	tx, err := in.db.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	cols := []string{"tenant_id", "device_id", "time", "received_at", "lat", "lon", "speed_kmh", "course", "altitude", "valid", "ignition", "attributes"}
	// COPY into a temp table, then INSERT ... ON CONFLICT so redelivered messages don't fail the batch.
	if _, err := tx.Exec(ctx, `CREATE TEMP TABLE positions_in (LIKE positions INCLUDING DEFAULTS) ON COMMIT DROP`); err != nil {
		return err
	}
	if _, err := tx.CopyFrom(ctx, pgx.Identifier{"positions_in"}, cols, pgx.CopyFromRows(data)); err != nil {
		return fmt.Errorf("copy: %w", err)
	}
	if _, err := tx.Exec(ctx, `INSERT INTO positions SELECT * FROM positions_in ON CONFLICT DO NOTHING`); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// resolve loads unknown IMEIs from gps_devices into the cache in one query.
func (in *Ingester) resolve(ctx context.Context, rows []row) error {
	var missing []string
	seen := map[string]bool{}
	for _, r := range rows {
		if _, ok := in.devices[r.imei]; !ok && !seen[r.imei] {
			seen[r.imei] = true
			missing = append(missing, r.imei)
		}
	}
	if len(missing) == 0 {
		return nil
	}
	res, err := in.db.Query(ctx, `SELECT imei, id, tenant_id FROM gps_devices WHERE imei = ANY($1)`, missing)
	if err != nil {
		return err
	}
	defer res.Close()
	for res.Next() {
		var imei string
		var ref deviceRef
		if err := res.Scan(&imei, &ref.id, &ref.tenantID); err != nil {
			return err
		}
		in.devices[imei] = ref
	}
	return res.Err()
}
