/** Idempotent schema. The one-time sample wipe is applied in code, not by repeating these deletes. */
export const MIGRATION_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS shops (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    hours_label TEXT NOT NULL DEFAULT '',
    service_area TEXT NOT NULL DEFAULT '',
    labor_rate NUMERIC NOT NULL DEFAULT 0,
    trip_fee NUMERIC NOT NULL DEFAULT 0,
    minimum_charge NUMERIC NOT NULL DEFAULT 0,
    weekly_goal NUMERIC NOT NULL DEFAULT 0,
    document JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS shop_members (
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('owner', 'employee')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (shop_id, user_id)
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS shop_members_owner_user ON shop_members (user_id) WHERE role = 'owner'`,
  `CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    sample BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE TABLE IF NOT EXISTS equipment (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL,
    type TEXT NOT NULL DEFAULT '',
    year INTEGER,
    make TEXT NOT NULL DEFAULT '',
    model TEXT NOT NULL DEFAULT '',
    serial TEXT NOT NULL DEFAULT '',
    sample BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE INDEX IF NOT EXISTS equipment_shop_idx ON equipment (shop_id)`,
  `CREATE INDEX IF NOT EXISTS equipment_serial_idx ON equipment (shop_id, lower(serial))`,
  `CREATE INDEX IF NOT EXISTS equipment_model_idx ON equipment (shop_id, lower(model))`,
  `CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL,
    title TEXT NOT NULL,
    stage TEXT NOT NULL,
    lead_source TEXT NOT NULL DEFAULT '',
    invoice_amount NUMERIC,
    invoice_date DATE,
    completed_on DATE,
    sample BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE INDEX IF NOT EXISTS jobs_shop_idx ON jobs (shop_id)`,
  `CREATE TABLE IF NOT EXISTS job_equipment (
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    job_id TEXT NOT NULL,
    equipment_id TEXT NOT NULL,
    PRIMARY KEY (shop_id, job_id, equipment_id)
  )`,
  `CREATE TABLE IF NOT EXISTS job_parts (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    job_id TEXT NOT NULL,
    part_number TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    qty NUMERIC NOT NULL,
    unit_cost NUMERIC NOT NULL,
    unit_price NUMERIC NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS payments (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    job_id TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    method TEXT NOT NULL,
    paid_on DATE
  )`,
  `CREATE INDEX IF NOT EXISTS payments_shop_idx ON payments (shop_id)`,
  `CREATE TABLE IF NOT EXISTS parts (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL,
    part_number TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    dealer_cost NUMERIC NOT NULL DEFAULT 0,
    list_price NUMERIC NOT NULL DEFAULT 0,
    on_hand NUMERIC NOT NULL DEFAULT 0,
    reorder_point NUMERIC NOT NULL DEFAULT 0,
    sample BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE INDEX IF NOT EXISTS parts_shop_idx ON parts (shop_id)`,
  `CREATE TABLE IF NOT EXISTS vendors (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    account_number TEXT,
    status TEXT NOT NULL DEFAULT '',
    sample BOOLEAN NOT NULL DEFAULT FALSE
  )`,
  `CREATE INDEX IF NOT EXISTS vendors_shop_idx ON vendors (shop_id)`,
  `CREATE TABLE IF NOT EXISTS purchase_orders (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL,
    number TEXT NOT NULL,
    status TEXT NOT NULL,
    created_on DATE,
    sent_on DATE,
    received_on DATE
  )`,
  `CREATE INDEX IF NOT EXISTS purchase_orders_shop_idx ON purchase_orders (shop_id)`,
  `CREATE TABLE IF NOT EXISTS po_lines (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    purchase_order_id TEXT NOT NULL,
    part_number TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    qty NUMERIC NOT NULL,
    unit_cost NUMERIC NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS flips (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    stage TEXT NOT NULL,
    sale_price NUMERIC
  )`,
  `CREATE INDEX IF NOT EXISTS flips_shop_idx ON flips (shop_id)`,
  `CREATE TABLE IF NOT EXISTS approvals (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    status TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS approvals_shop_idx ON approvals (shop_id)`,
  `CREATE TABLE IF NOT EXISTS price_book (
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL,
    part_number TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    dealer_cost NUMERIC NOT NULL DEFAULT 0,
    list_price NUMERIC NOT NULL DEFAULT 0,
    upc TEXT,
    category TEXT,
    pack_qty NUMERIC,
    superseded_by TEXT,
    oem_brand TEXT,
    oem_part_number TEXT,
    discontinued BOOLEAN NOT NULL DEFAULT FALSE,
    truncated BOOLEAN NOT NULL DEFAULT FALSE,
    short_description TEXT,
    web_description TEXT,
    oem_from_description BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (shop_id, vendor_id, part_number)
  )`,
  `ALTER TABLE price_book ADD COLUMN IF NOT EXISTS short_description TEXT`,
  `ALTER TABLE price_book ADD COLUMN IF NOT EXISTS web_description TEXT`,
  `ALTER TABLE price_book ADD COLUMN IF NOT EXISTS oem_from_description BOOLEAN NOT NULL DEFAULT FALSE`,
  `CREATE TABLE IF NOT EXISTS part_cross_refs (
    shop_id TEXT NOT NULL REFERENCES shops (id) ON DELETE CASCADE,
    vendor_id TEXT NOT NULL,
    vendor_part_number TEXT NOT NULL,
    oem_brand TEXT NOT NULL DEFAULT '',
    oem_part_number TEXT NOT NULL,
    oem_part_key TEXT NOT NULL,
    web_description TEXT,
    PRIMARY KEY (shop_id, vendor_id, vendor_part_number, oem_brand, oem_part_number)
  )`,
  `CREATE INDEX IF NOT EXISTS price_book_part_idx ON price_book (shop_id, lower(part_number))`,
  `CREATE INDEX IF NOT EXISTS price_book_oem_idx ON price_book (shop_id, lower(oem_part_number))`,
  `CREATE INDEX IF NOT EXISTS part_cross_refs_oem_idx ON part_cross_refs (shop_id, oem_part_key)`,
  `CREATE INDEX IF NOT EXISTS part_cross_refs_part_idx ON part_cross_refs (shop_id, vendor_id, vendor_part_number)`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS shop_id TEXT`,
  `ALTER TABLE equipment ADD COLUMN IF NOT EXISTS shop_id TEXT`,
  `ALTER TABLE jobs ADD COLUMN IF NOT EXISTS shop_id TEXT`,
  `ALTER TABLE job_parts ADD COLUMN IF NOT EXISTS shop_id TEXT`,
  `ALTER TABLE job_equipment ADD COLUMN IF NOT EXISTS shop_id TEXT`,
];

export const SAMPLE_WIPE_TABLES = [
  "po_lines",
  "purchase_orders",
  "payments",
  "job_parts",
  "job_equipment",
  "jobs",
  "parts",
  "equipment",
  "vendors",
  "flips",
  "approvals",
  "customers",
  "shop_members",
  "shops",
  "shop_document",
];

export const WIPE_MIGRATION_ID = "003_remove_shared_sample";
