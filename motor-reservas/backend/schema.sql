-- Modelo de referencia para futura migración a PostgreSQL.
-- El piloto actual usa el esquema SQLite creado por store.cjs; este archivo NO se ejecuta.
-- Propuesta para PostgreSQL. No ejecutada ni conectada al frontend.
-- Migrar mediante un rol propietario; nunca con un rol público.
BEGIN;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE units (
 id text PRIMARY KEY,
 name text NOT NULL,
 capacity integer NOT NULL CHECK (capacity > 0),
 operational_status text NOT NULL CHECK (operational_status IN ('operational','verify','maintenance')),
 net_cents integer NOT NULL CHECK (net_cents >= 0),
 price_version text NOT NULL,
 verified_at timestamptz
);
CREATE TABLE reservation_requests (
 id uuid PRIMARY KEY,
 idempotency_key uuid UNIQUE NOT NULL,
 payload_hash text NOT NULL,
 unit_id text NOT NULL REFERENCES units(id),
 arrival date NOT NULL,
 departure date NOT NULL CHECK (departure > arrival),
 guests integer NOT NULL CHECK (guests > 0),
 contact_name text NOT NULL,
 contact_channel text NOT NULL,
 status text NOT NULL DEFAULT 'inquiry' CHECK (status IN ('inquiry','quoted','pending_payment','confirmed','checked_in','early_departure','completed','cancelled','no_show')),
 -- Instantánea del precio calculado por el servidor, nunca un total del cliente.
 net_cents integer CHECK (net_cents >= 0),
 tax_cents integer CHECK (tax_cents >= 0),
 service_cents integer CHECK (service_cents >= 0),
 rounding_cents integer NOT NULL DEFAULT 0,
 total_cents integer CHECK (total_cents = net_cents + tax_cents + service_cents + rounding_cents),
 price_version text,
 created_at timestamptz NOT NULL DEFAULT now()
);
-- Todas las ocupaciones comparten una tabla: reservas, bloqueos y mantenimiento.
-- Una consulta no bloquea inventario hasta adquirir una asignación explícita.
CREATE TABLE allocations (
 id uuid PRIMARY KEY,
 unit_id text NOT NULL REFERENCES units(id),
 request_id uuid UNIQUE REFERENCES reservation_requests(id),
 kind text NOT NULL CHECK (kind IN ('hold','stay','maintenance')),
 arrival date NOT NULL,
 departure date NOT NULL CHECK (departure > arrival),
 active boolean NOT NULL DEFAULT true,
 expires_at timestamptz,
 CHECK (kind <> 'hold' OR expires_at IS NOT NULL),
 EXCLUDE USING gist (
   unit_id WITH =,
   daterange(arrival, departure, '[)') WITH &&
 ) WHERE (active)
);
CREATE TABLE payments (
 id uuid PRIMARY KEY,
 request_id uuid NOT NULL REFERENCES reservation_requests(id),
 amount_cents integer NOT NULL CHECK (amount_cents > 0),
 method text NOT NULL CHECK (method IN ('transfer','cash')),
 reference text UNIQUE,
 verified_by text NOT NULL,
 verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_events (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 actor_id text NOT NULL,
 action text NOT NULL,
 entity_id text NOT NULL,
 before_value jsonb,
 after_value jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
-- No datos operativos ni usuarios reales. No permisos públicos.
REVOKE ALL ON units,reservation_requests,allocations,payments,audit_events FROM PUBLIC;
COMMIT;
