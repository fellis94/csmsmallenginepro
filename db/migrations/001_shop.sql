-- Crafted Steel shop schema.
-- The app runs this file's statements on the first request after DATABASE_URL is set.
-- They are also safe to paste into the Neon SQL editor. Nothing here drops data.

CREATE TABLE IF NOT EXISTS shop_document (
  id TEXT PRIMARY KEY,
  document JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  sample BOOLEAN NOT NULL DEFAULT FALSE
);

-- Billing is always the customer. This row is the machine that was worked on.
CREATE TABLE IF NOT EXISTS equipment (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  type TEXT NOT NULL DEFAULT '',
  year INTEGER,
  make TEXT NOT NULL DEFAULT '',
  model TEXT NOT NULL DEFAULT '',
  serial TEXT NOT NULL DEFAULT '',
  sample BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS equipment_customer_idx ON equipment (customer_id);
CREATE INDEX IF NOT EXISTS equipment_serial_idx ON equipment (lower(serial));
CREATE INDEX IF NOT EXISTS equipment_model_idx ON equipment (lower(model));

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  stage TEXT NOT NULL,
  lead_source TEXT NOT NULL DEFAULT '',
  invoice_amount NUMERIC,
  invoice_date DATE,
  completed_on DATE,
  sample BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS job_equipment (
  job_id TEXT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  equipment_id TEXT NOT NULL REFERENCES equipment (id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, equipment_id)
);

CREATE TABLE IF NOT EXISTS job_parts (
  id TEXT PRIMARY KEY,
  job_id TEXT NOT NULL REFERENCES jobs (id) ON DELETE CASCADE,
  part_number TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  qty NUMERIC NOT NULL,
  unit_cost NUMERIC NOT NULL,
  unit_price NUMERIC NOT NULL
);
