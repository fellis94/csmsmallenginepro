import "server-only";
import { addVendor } from "@/lib/actions";
import { sellPrice } from "@/lib/price-rule";
import { isDiscontinuedDescription, parseOem } from "@/lib/oem-desc";
import { parseMoney, parseOptionalNumber } from "@/lib/price-columns";
import { loadShopForUser, saveShopForUser, withShopDb } from "@/lib/store";
import type { Vendor } from "@/lib/types";

export type PriceRowInput = {
  row: number;
  partNumber: string;
  description: string;
  dealerCost: string;
  listPrice: string;
  upc: string;
  category: string;
  packQty: string;
  supersededBy: string;
};

export type PriceMatch = {
  partNumber: string;
  description: string;
  dealerCost: number;
  listPrice: number;
  sellPrice: number;
  vendorId: string;
  upc: string | null;
  category: string | null;
  packQty: number | null;
  supersededBy: string | null;
  oemBrand: string | null;
  oemPartNumber: string | null;
  discontinued: boolean;
  exact: boolean;
};

const BATCH_LIMIT = 400;

export async function lookupPriceBook(user: { id: string; email: string }, query: string): Promise<{ count: number; matches: PriceMatch[] }> {
  const q = query.trim();
  return withShopDb(user, async (sql, shopId) => {
    const counted = await sql`SELECT COUNT(*)::int AS n FROM price_book WHERE shop_id = ${shopId}`;
    const count = Number((counted[0] as { n?: number | string } | undefined)?.n ?? 0);
    if (q.length < 2) return { count, matches: [] };
    const state = await loadShopForUser(user);
    const exact = q.toLowerCase();
    const rows = await sql.query(
      `SELECT part_number, description, dealer_cost::float AS dealer_cost, list_price::float AS list_price, vendor_id, upc, category, pack_qty::float AS pack_qty, superseded_by,
              oem_brand, oem_part_number, discontinued
       FROM price_book
       WHERE shop_id = $1 AND discontinued = FALSE AND (
         lower(part_number) LIKE $2
         OR lower(coalesce(oem_part_number, '')) LIKE $2
         OR lower(description) LIKE $4
       )
       ORDER BY (lower(part_number) = $3) DESC, (lower(coalesce(oem_part_number, '')) = $3) DESC, part_number
       LIMIT 8`,
      [shopId, `${exact}%`, exact, `%${exact}%`],
    );
    const matches = (rows as {
      part_number: string;
      description: string;
      dealer_cost: number;
      list_price: number;
      vendor_id: string;
      upc: string | null;
      category: string | null;
      pack_qty: number | null;
      superseded_by: string | null;
      oem_brand: string | null;
      oem_part_number: string | null;
      discontinued: boolean;
    }[]).map((row) => ({
      partNumber: row.part_number,
      description: row.description,
      dealerCost: Number(row.dealer_cost),
      listPrice: Number(row.list_price),
      sellPrice: sellPrice(Number(row.dealer_cost), Number(row.list_price), state.settings),
      vendorId: row.vendor_id,
      upc: row.upc,
      category: row.category,
      packQty: row.pack_qty == null ? null : Number(row.pack_qty),
      supersededBy: row.superseded_by,
      oemBrand: row.oem_brand,
      oemPartNumber: row.oem_part_number,
      discontinued: Boolean(row.discontinued),
      exact: row.part_number.toLowerCase() === exact || (row.oem_part_number ?? "").toLowerCase() === exact || row.description.toLowerCase() === exact,
    }));
    return { count, matches };
  });
}

export async function importPriceBatch(
  user: { id: string; email: string },
  input: { vendorId?: string; vendorName?: string; rows: PriceRowInput[] },
): Promise<{ added: number; updated: number; skipped: number; blankPrices: number; discontinued: number; errors: { row: number; partNumber: string; message: string }[] }> {
  if (!Array.isArray(input.rows) || input.rows.length === 0) {
    return { added: 0, updated: 0, skipped: 0, blankPrices: 0, discontinued: 0, errors: [] };
  }
  if (input.rows.length > BATCH_LIMIT) {
    throw new Error(`Send at most ${BATCH_LIMIT} rows at a time.`);
  }
  const vendorId = await vendorForImport(user, input.vendorId ?? "", input.vendorName ?? "");
  const errors: { row: number; partNumber: string; message: string }[] = [];
  const ready = new Map<string, {
    part_number: string;
    description: string;
    dealer_cost: number;
    list_price: number;
    upc: string;
    category: string;
    pack_qty: number | null;
    superseded_by: string;
    oem_brand: string;
    oem_part_number: string;
    discontinued: boolean;
    truncated: boolean;
  }>();
  let skipped = 0;
  let blankPrices = 0;
  let discontinued = 0;
  for (const row of input.rows) {
    const partNumber = String(row.partNumber ?? "").trim().slice(0, 80);
    if (!partNumber) {
      skipped += 1;
      continue;
    }
    const costText = String(row.dealerCost ?? "").trim();
    const listText = String(row.listPrice ?? "").trim();
    if (!costText && !listText) {
      skipped += 1;
      blankPrices += 1;
      continue;
    }
    const dealerCost = costText ? parseMoney(costText) : 0;
    const listPrice = listText ? parseMoney(listText) : 0;
    const packQty = parseOptionalNumber(String(row.packQty ?? ""));
    if (dealerCost == null || listPrice == null || (String(row.packQty ?? "").trim() && packQty == null)) {
      errors.push({ row: row.row, partNumber: "", message: "A price or pack qty is not a number." });
      continue;
    }
    const description = String(row.description ?? "").trim().slice(0, 500);
    const category = String(row.category ?? "").trim().slice(0, 120);
    const oem = parseOem(description);
    const dropped = isDiscontinuedDescription(description, category);
    if (dropped) discontinued += 1;
    if (ready.has(partNumber)) skipped += 1;
    ready.set(partNumber, {
      part_number: partNumber,
      description,
      dealer_cost: dealerCost,
      list_price: listPrice,
      upc: String(row.upc ?? "").trim().slice(0, 32),
      category,
      pack_qty: packQty,
      superseded_by: String(row.supersededBy ?? "").trim().slice(0, 80),
      oem_brand: oem.brand ?? "",
      oem_part_number: oem.part ?? "",
      discontinued: dropped,
      truncated: oem.truncated,
    });
  }
  const payload = [...ready.values()];
  if (payload.length === 0) return { added: 0, updated: 0, skipped, blankPrices, discontinued, errors };
  const counts = await withShopDb(user, async (sql, shopId) => {
    const result = await sql.query(
      `WITH incoming AS (
         SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(
           part_number text, description text, dealer_cost numeric, list_price numeric, upc text, category text, pack_qty numeric, superseded_by text,
           oem_brand text, oem_part_number text, discontinued boolean, truncated boolean
         )
       ),
       existing AS (
         SELECT part_number FROM price_book
         WHERE shop_id = $2 AND vendor_id = $3 AND part_number IN (SELECT part_number FROM incoming)
       ),
       upserted AS (
         INSERT INTO price_book (
           shop_id, vendor_id, part_number, description, dealer_cost, list_price, upc, category, pack_qty, superseded_by,
           oem_brand, oem_part_number, discontinued, truncated
         )
         SELECT $2, $3, part_number, description, dealer_cost, list_price, NULLIF(upc, ''), NULLIF(category, ''), pack_qty, NULLIF(superseded_by, ''),
           NULLIF(oem_brand, ''), NULLIF(oem_part_number, ''), COALESCE(discontinued, FALSE), COALESCE(truncated, FALSE)
         FROM incoming
         ON CONFLICT (shop_id, vendor_id, part_number) DO UPDATE SET
           description = EXCLUDED.description,
           dealer_cost = EXCLUDED.dealer_cost,
           list_price = EXCLUDED.list_price,
           upc = EXCLUDED.upc,
           category = EXCLUDED.category,
           pack_qty = EXCLUDED.pack_qty,
           superseded_by = EXCLUDED.superseded_by,
           oem_brand = EXCLUDED.oem_brand,
           oem_part_number = EXCLUDED.oem_part_number,
           discontinued = EXCLUDED.discontinued,
           truncated = EXCLUDED.truncated
         RETURNING part_number
       )
       SELECT
         (SELECT COUNT(*)::int FROM upserted WHERE part_number NOT IN (SELECT part_number FROM existing)) AS added,
         (SELECT COUNT(*)::int FROM upserted WHERE part_number IN (SELECT part_number FROM existing)) AS updated`,
      [JSON.stringify(payload), shopId, vendorId],
    );
    const row = result[0] as { added?: number; updated?: number } | undefined;
    return { added: Number(row?.added ?? 0), updated: Number(row?.updated ?? 0) };
  });
  return { ...counts, skipped, blankPrices, discontinued, errors };
}

async function vendorForImport(user: { id: string; email: string }, vendorId: string, vendorName: string): Promise<string> {
  const state = await loadShopForUser(user);
  const named = vendorName.trim();
  const existingId = state.vendors.find((vendor) => vendor.id === vendorId)?.id;
  if (existingId) return existingId;
  const byName = state.vendors.find((vendor) => named && vendor.name.toLowerCase() === named.toLowerCase());
  if (byName) return byName.id;
  if (!named) throw new Error("Choose a vendor for this file.");
  const created: Vendor = {
    id: `ven_${crypto.randomUUID().slice(0, 8)}`,
    name: named,
    aliases: [],
    kind: "Supplier",
    website: null,
    address: null,
    orderHow: "",
    accountNumber: null,
    program: null,
    repName: null,
    repPhone: null,
    repEmail: null,
    secondaryContact: null,
    status: "active",
    terms: "",
    minimumNote: null,
    leadTime: "",
    cutoff: null,
    shippingNote: "",
    returnsNote: null,
    notes: "",
    confirmed: true,
  };
  await saveShopForUser(user, addVendor(state, created));
  return created.id;
}
