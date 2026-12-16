import { neon } from "@neondatabase/serverless";
import { MIGRATION_STATEMENTS } from "@/lib/db";
import { isShopState } from "@/lib/guard";
import { createSeed } from "@/lib/seed";
import type { ShopState } from "@/lib/types";

export function databaseUrl(): string | null {
  for (const name of ["DATABASE_URL", "POSTGRES_URL", "DATABASE_URL_UNPOOLED"]) {
    const trimmed = process.env[name]?.trim();
    if (trimmed) return trimmed;
  }
  return null;
}

function client() {
  const url = databaseUrl();
  if (!url) return null;
  return neon(url);
}

type Sql = NonNullable<ReturnType<typeof client>>;

async function migrate(sql: Sql) {
  for (const statement of MIGRATION_STATEMENTS) {
    await sql.query(statement);
  }
}

async function syncTables(sql: Sql, state: ShopState) {
  await sql.query(`DELETE FROM job_parts`);
  await sql.query(`DELETE FROM job_equipment`);
  await sql.query(`DELETE FROM jobs`);
  await sql.query(`DELETE FROM equipment`);
  await sql.query(`DELETE FROM customers`);
  for (const customer of state.customers) {
    await sql.query(
      `INSERT INTO customers (id, name, phone, email, address, notes, sample) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [customer.id, customer.name, customer.phone, customer.email, customer.address, customer.notes, customer.sample],
    );
  }
  for (const unit of state.equipment) {
    await sql.query(
      `INSERT INTO equipment (id, customer_id, type, year, make, model, serial, sample) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [unit.id, unit.customerId, unit.type, unit.year, unit.make, unit.model, unit.serial, unit.sample],
    );
  }
  for (const job of state.jobs) {
    await sql.query(
      `INSERT INTO jobs (id, customer_id, title, stage, lead_source, invoice_amount, invoice_date, completed_on, sample)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [job.id, job.customerId, job.title, job.stage, job.leadSource, job.invoiceAmount, job.invoiceDate, job.completedOn, job.sample],
    );
    for (const equipmentId of job.equipmentIds) {
      await sql.query(`INSERT INTO job_equipment (job_id, equipment_id) VALUES ($1, $2)`, [job.id, equipmentId]);
    }
    for (const part of job.parts) {
      await sql.query(
        `INSERT INTO job_parts (id, job_id, part_number, description, qty, unit_cost, unit_price) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [part.id, job.id, part.partNumber, part.description, part.qty, part.unitCost, part.unitPrice],
      );
    }
  }
}

async function customerCount(sql: Sql): Promise<number> {
  const rows = await sql`SELECT COUNT(*)::int AS n FROM customers`;
  const count = (rows[0] as { n?: number | string } | undefined)?.n ?? 0;
  return Number(count);
}

/** Create tables if needed, then load the shop. Sample rows are inserted only when the database has no shop record and no customers. */
export async function ensureShopDatabase(): Promise<void> {
  const sql = client();
  if (!sql) return;
  await migrate(sql);
  await loadShop();
}

export async function loadShop(): Promise<ShopState> {
  const sql = client();
  if (!sql) return createSeed();
  await migrate(sql);
  const rows = await sql`SELECT document FROM shop_document WHERE id = 'shop'`;
  const row = rows[0] as { document?: unknown } | undefined;
  const document = row ? (typeof row.document === "string" ? JSON.parse(row.document) : row.document) : null;
  if (isShopState(document)) {
    if ((await customerCount(sql)) === 0 && document.customers.length > 0) {
      await syncTables(sql, document);
    }
    return document;
  }
  if ((await customerCount(sql)) > 0) {
    throw new Error("The shop record is missing, and the database already has customers. Sample data was not loaded.");
  }
  const seed = createSeed();
  await saveShop(seed);
  return seed;
}

export async function saveShop(state: ShopState): Promise<void> {
  const sql = client();
  if (!sql) throw new Error("DATABASE_URL is not set.");
  await migrate(sql);
  await sql.query(
    `INSERT INTO shop_document (id, document, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET document = EXCLUDED.document, updated_at = NOW()`,
    ["shop", JSON.stringify(state)],
  );
  await syncTables(sql, state);
}
