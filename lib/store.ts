import { neon } from "@neondatabase/serverless";
import { isShopState } from "@/lib/guard";
import { createSeed } from "@/lib/seed";
import type { ShopState } from "@/lib/types";

function client() {
  const url = process.env.DATABASE_URL;
  if (!url) return null;
  return neon(url);
}

const createTable = `CREATE TABLE IF NOT EXISTS shop_document (
  id TEXT PRIMARY KEY,
  document JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;

export async function loadShop(): Promise<ShopState> {
  const sql = client();
  if (!sql) return createSeed();
  await sql.query(createTable);
  const rows = await sql`SELECT document FROM shop_document WHERE id = 'shop'`;
  const row = rows[0] as { document?: unknown } | undefined;
  if (!row) {
    const seed = createSeed();
    await saveShop(seed);
    return seed;
  }
  const document = typeof row.document === "string" ? JSON.parse(row.document) : row.document;
  if (!isShopState(document)) return createSeed();
  return document;
}

export async function saveShop(state: ShopState): Promise<void> {
  const sql = client();
  if (!sql) throw new Error("DATABASE_URL is not set.");
  await sql.query(createTable);
  await sql.query(
    `INSERT INTO shop_document (id, document, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (id) DO UPDATE SET document = EXCLUDED.document, updated_at = NOW()`,
    ["shop", JSON.stringify(state)],
  );
}
