-- +goose Up
CREATE EXTENSION IF NOT EXISTS timescaledb;
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE tenants (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE gps_devices (
  id         bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id  bigint NOT NULL REFERENCES tenants,
  imei       text NOT NULL UNIQUE,
  protocol   text NOT NULL CHECK (protocol IN ('teltonika', 'queclink', 'gt06', 'osmand')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON gps_devices (tenant_id);

-- Column order matters: ingest does INSERT ... SELECT * from a LIKE copy of this table.
CREATE TABLE positions (
  tenant_id   bigint NOT NULL,
  device_id   bigint NOT NULL,
  time        timestamptz NOT NULL,
  received_at timestamptz NOT NULL,
  lat         double precision NOT NULL,
  lon         double precision NOT NULL,
  speed_kmh   real,
  course      real,
  altitude    real,
  valid       boolean NOT NULL,
  ignition    boolean,
  attributes  jsonb,
  PRIMARY KEY (device_id, time)
);
SELECT create_hypertable('positions', by_range('time', INTERVAL '1 day'));
ALTER TABLE positions SET (timescaledb.compress, timescaledb.compress_segmentby = 'device_id', timescaledb.compress_orderby = 'time DESC');
SELECT add_compression_policy('positions', INTERVAL '2 days');
SELECT add_retention_policy('positions', INTERVAL '90 days');

-- +goose Down
DROP TABLE positions;
DROP TABLE gps_devices;
DROP TABLE tenants;
