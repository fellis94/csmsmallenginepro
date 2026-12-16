import { neon } from "@neondatabase/serverless";
import { applyCraftedSteelVendors, isCraftedSteelOwner } from "@/lib/crafted-steel-vendors";
import { MIGRATION_STATEMENTS, SAMPLE_WIPE_TABLES, WIPE_MIGRATION_ID } from "@/lib/db";
import { emptyShop } from "@/lib/empty-shop";
import { normalizeShop } from "@/lib/normalize";
import { isShopState } from "@/lib/guard";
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

function quoteIdent(name: string): string {
  return `"${name.replace(/"/g, '""')}"`;
}

function emailListSql(emails: string[]): string {
  const safe = emails.filter((email) => /^[a-z0-9.@+-]+$/.test(email));
  return `lower(email) IN (${safe.map((email) => `'${email}'`).join(", ")})`;
}

async function deleteAuthAccounts(sql: Sql, migrationId: string, emails: string[], shopNames: string[]) {
  const applied = await sql`SELECT id FROM schema_migrations WHERE id = ${migrationId}`;
  if (applied.length > 0) return;
  const match = emailListSql(emails);
  const authTable = await sql`SELECT to_regclass('neon_auth.user') AS name`;
  const authExists = Boolean((authTable[0] as { name?: string | null } | undefined)?.name);
  try {
    if (authExists && (await tableExists(sql, "shops"))) {
      await sql.query(
        `DELETE FROM shops WHERE id IN (
           SELECT shop_id FROM shop_members
           WHERE user_id IN (SELECT id::text FROM neon_auth."user" WHERE ${match})
         )`,
      );
    }
    if (shopNames.length > 0 && (await tableExists(sql, "shops"))) {
      const names = shopNames.map((name) => `'${name.replace(/'/g, "''")}'`).join(", ");
      await sql.query(`DELETE FROM shops WHERE name IN (${names})`);
    }
    if (authExists) {
      const refs = await sql`
        SELECT kcu.table_schema AS schema, kcu.table_name AS table_name, kcu.column_name AS column_name
        FROM information_schema.referential_constraints rc
        JOIN information_schema.key_column_usage kcu
          ON kcu.constraint_name = rc.constraint_name AND kcu.constraint_schema = rc.constraint_schema
        JOIN information_schema.constraint_column_usage ccu
          ON ccu.constraint_name = rc.unique_constraint_name AND ccu.constraint_schema = rc.unique_constraint_schema
        WHERE ccu.table_schema = 'neon_auth' AND ccu.table_name = 'user' AND ccu.column_name = 'id'
      `;
      for (const ref of refs as { schema: string; table_name: string; column_name: string }[]) {
        await sql.query(
          `DELETE FROM ${quoteIdent(ref.schema)}.${quoteIdent(ref.table_name)}
           WHERE ${quoteIdent(ref.column_name)}::text IN (SELECT id::text FROM neon_auth."user" WHERE ${match})`,
        );
      }
      const verification = await sql`SELECT to_regclass('neon_auth.verification') AS name`;
      if ((verification[0] as { name?: string | null } | undefined)?.name) {
        await sql.query(`DELETE FROM neon_auth.verification WHERE ${match.replace("lower(email)", "lower(identifier)")}`);
      }
      await sql.query(`DELETE FROM neon_auth."user" WHERE ${match}`);
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not delete preview accounts.";
    console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]"));
  }
  let authLeft = 0;
  if (authExists) {
    try {
      const left = await sql.query(`SELECT COUNT(*)::int AS n FROM neon_auth."user" WHERE ${match}`);
      authLeft = Number((left[0] as { n?: number | string } | undefined)?.n ?? 0);
    } catch {
      authLeft = 1;
    }
  }
  if (authLeft === 0) {
    await sql`INSERT INTO schema_migrations (id) VALUES (${migrationId}) ON CONFLICT (id) DO NOTHING`;
  }
}

async function tableExists(sql: Sql, name: string): Promise<boolean> {
  const rows = await sql`SELECT to_regclass(${`public.${name}`}) AS name`;
  return Boolean((rows[0] as { name?: string | null } | undefined)?.name);
}

export async function migrate(sql: Sql = client()!) {
  if (!sql) return;
  await sql.query(MIGRATION_STATEMENTS[0]);
  const applied = await sql`SELECT id FROM schema_migrations WHERE id = ${WIPE_MIGRATION_ID}`;
  if (applied.length === 0) {
    for (const table of SAMPLE_WIPE_TABLES) {
      if (await tableExists(sql, table)) await sql.query(`DELETE FROM ${table}`);
    }
    await sql`INSERT INTO schema_migrations (id) VALUES (${WIPE_MIGRATION_ID}) ON CONFLICT (id) DO NOTHING`;
  }
  await deleteAuthAccounts(
    sql,
    "004_delete_preview_test_accounts",
    ["shop-alpha-check@example.com", "shop-beta-check@example.com"],
    ["Shop Alpha Check", "Shop Beta Check"],
  );
  await deleteAuthAccounts(sql, "005_delete_preview_signin_check", ["preview-signin-check@example.com"], []);
  await deleteAuthAccounts(sql, "006_delete_field_flow_check", ["field-flow-check@example.com"], []);
  await deleteAuthAccounts(sql, "007_delete_rotary_import_check", ["rotary-import-check@example.com"], []);
  await deleteAuthAccounts(sql, "008_delete_part_fill_check", ["part-fill-check@example.com"], []);
  const statements = MIGRATION_STATEMENTS.slice(1);
  for (const statement of statements.filter((item) => !item.startsWith("CREATE INDEX"))) {
    await sql.query(statement);
  }
  for (const statement of statements.filter((item) => item.startsWith("CREATE INDEX"))) {
    await sql.query(statement);
  }
}

async function syncTables(sql: Sql, shopId: string, state: ShopState) {
  await sql.query(`DELETE FROM po_lines WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM purchase_orders WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM payments WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM job_parts WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM job_equipment WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM jobs WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM parts WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM equipment WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM vendors WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM flips WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM approvals WHERE shop_id = $1`, [shopId]);
  await sql.query(`DELETE FROM customers WHERE shop_id = $1`, [shopId]);

  for (const customer of state.customers) {
    await sql.query(
      `INSERT INTO customers (id, shop_id, name, phone, email, address, notes, sample) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [customer.id, shopId, customer.name, customer.phone, customer.email, customer.address, customer.notes, customer.sample],
    );
  }
  for (const unit of state.equipment) {
    await sql.query(
      `INSERT INTO equipment (id, shop_id, customer_id, type, year, make, model, serial, sample) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [unit.id, shopId, unit.customerId, unit.type, unit.year, unit.make, unit.model, unit.serial, unit.sample],
    );
  }
  for (const vendor of state.vendors) {
    await sql.query(
      `INSERT INTO vendors (id, shop_id, name, account_number, status, sample) VALUES ($1,$2,$3,$4,$5,$6)`,
      [vendor.id, shopId, vendor.name, vendor.accountNumber, vendor.status, false],
    );
  }
  for (const part of state.parts) {
    await sql.query(
      `INSERT INTO parts (id, shop_id, vendor_id, part_number, description, dealer_cost, list_price, on_hand, reorder_point, sample)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [part.id, shopId, part.vendorId, part.partNumber, part.description, part.dealerCost, part.listPrice, part.onHand, part.reorderPoint, part.sample],
    );
  }
  for (const job of state.jobs) {
    await sql.query(
      `INSERT INTO jobs (id, shop_id, customer_id, title, stage, lead_source, invoice_amount, invoice_date, completed_on, sample)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [job.id, shopId, job.customerId, job.title, job.stage, job.leadSource, job.invoiceAmount, job.invoiceDate, job.completedOn, job.sample],
    );
    for (const equipmentId of job.equipmentIds) {
      await sql.query(`INSERT INTO job_equipment (shop_id, job_id, equipment_id) VALUES ($1,$2,$3)`, [shopId, job.id, equipmentId]);
    }
    for (const part of job.parts) {
      await sql.query(
        `INSERT INTO job_parts (id, shop_id, job_id, part_number, description, qty, unit_cost, unit_price) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [part.id, shopId, job.id, part.partNumber, part.description, part.qty, part.unitCost, part.unitPrice],
      );
    }
    for (const payment of job.payments) {
      await sql.query(
        `INSERT INTO payments (id, shop_id, job_id, amount, method, paid_on) VALUES ($1,$2,$3,$4,$5,$6)`,
        [payment.id, shopId, job.id, payment.amount, payment.method, payment.date],
      );
    }
  }
  for (const order of state.purchaseOrders) {
    await sql.query(
      `INSERT INTO purchase_orders (id, shop_id, vendor_id, number, status, created_on, sent_on, received_on) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [order.id, shopId, order.vendorId, order.number, order.status, order.createdOn, order.sentOn, order.receivedOn],
    );
    for (const line of order.lines) {
      await sql.query(
        `INSERT INTO po_lines (id, shop_id, purchase_order_id, part_number, description, qty, unit_cost) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [line.id, shopId, order.id, line.partNumber, line.description, line.qty, line.unitCost],
      );
    }
  }
  for (const flip of state.flips) {
    await sql.query(`INSERT INTO flips (id, shop_id, title, stage, sale_price) VALUES ($1,$2,$3,$4,$5)`, [
      flip.id,
      shopId,
      flip.title,
      flip.stage,
      flip.salePrice,
    ]);
  }
  for (const approval of state.approvals) {
    await sql.query(`INSERT INTO approvals (id, shop_id, title, status) VALUES ($1,$2,$3,$4)`, [
      approval.id,
      shopId,
      approval.title,
      approval.status,
    ]);
  }
}

async function createShop(sql: Sql, user: { id: string; email: string }): Promise<string> {
  const shopId = crypto.randomUUID();
  let state = emptyShop();
  if (isCraftedSteelOwner(user.email)) state = applyCraftedSteelVendors(state);
  const settings = state.settings;
  await sql.query(
    `INSERT INTO shops (id, name, hours_label, service_area, labor_rate, trip_fee, minimum_charge, weekly_goal, document)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
    [shopId, settings.shopName, settings.hoursLabel, settings.serviceArea, settings.laborRate, settings.tripFee, settings.minimumCharge, settings.weeklyGoal, JSON.stringify(state)],
  );
  await sql.query(`INSERT INTO shop_members (shop_id, user_id, role) VALUES ($1,$2,'owner')`, [shopId, user.id]);
  await syncTables(sql, shopId, state);
  return shopId;
}

async function shopIdForUser(sql: Sql, user: { id: string; email: string }): Promise<string> {
  const rows = await sql`SELECT shop_id FROM shop_members WHERE user_id = ${user.id} AND role = 'owner' LIMIT 1`;
  const existing = (rows[0] as { shop_id?: string } | undefined)?.shop_id;
  if (existing) return existing;
  return createShop(sql, user);
}

export async function ensureShopDatabase(): Promise<void> {
  const sql = client();
  if (!sql) return;
  await migrate(sql);
}

export async function loadShopForUser(user: { id: string; email: string }): Promise<ShopState> {
  const sql = client();
  if (!sql) throw new Error("DATABASE_URL is not set.");
  await migrate(sql);
  const shopId = await shopIdForUser(sql, user);
  const rows = await sql`SELECT document FROM shops WHERE id = ${shopId}`;
  const raw = (rows[0] as { document?: unknown } | undefined)?.document;
  const document = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!isShopState(document)) return emptyShop();
  return normalizeShop(document);
}

export async function saveShopForUser(user: { id: string; email: string }, state: ShopState): Promise<void> {
  const sql = client();
  if (!sql) throw new Error("DATABASE_URL is not set.");
  await migrate(sql);
  const shopId = await shopIdForUser(sql, user);
  const settings = state.settings;
  await sql.query(
    `UPDATE shops
     SET name = $2, hours_label = $3, service_area = $4, labor_rate = $5, trip_fee = $6, minimum_charge = $7, weekly_goal = $8, document = $9::jsonb
     WHERE id = $1`,
    [shopId, settings.shopName, settings.hoursLabel, settings.serviceArea, settings.laborRate, settings.tripFee, settings.minimumCharge, settings.weeklyGoal, JSON.stringify(state)],
  );
  await syncTables(sql, shopId, state);
}

export async function withShopDb<T>(
  user: { id: string; email: string },
  run: (sql: Sql, shopId: string) => Promise<T>,
): Promise<T> {
  const sql = client();
  if (!sql) throw new Error("DATABASE_URL is not set.");
  await migrate(sql);
  const shopId = await shopIdForUser(sql, user);
  return run(sql, shopId);
}

export async function countSampleRows(sql: Sql = client()!): Promise<number> {
  const rows = await sql`SELECT
    (SELECT COUNT(*) FROM customers WHERE sample = true) +
    (SELECT COUNT(*) FROM jobs WHERE sample = true) +
    (SELECT COUNT(*) FROM equipment WHERE sample = true) AS n`;
  return Number((rows[0] as { n?: number | string } | undefined)?.n ?? 0);
}
