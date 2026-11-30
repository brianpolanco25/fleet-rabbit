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
