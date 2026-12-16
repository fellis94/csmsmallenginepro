import "server-only";
import { addVendor } from "@/lib/actions";
import { sellPrice } from "@/lib/price-rule";
import { isDiscontinuedDescription, parseOem } from "@/lib/oem-desc";
import { partKey, splitBrandQuery } from "@/lib/part-key";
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
  oemFromDescription: boolean;
  matchedOem: { brand: string; number: string }[];
  shortDescription: string | null;
};

const BATCH_LIMIT = 400;

export async function lookupPriceBook(user: { id: string; email: string }, query: string): Promise<{ count: number; crossRefCount?: number; matches: PriceMatch[] }> {
  const q = query.trim();
  return withShopDb(user, async (sql, shopId) => {
    const counted = await sql`SELECT COUNT(*)::int AS n FROM price_book WHERE shop_id = ${shopId}`;
    const count = Number((counted[0] as { n?: number | string } | undefined)?.n ?? 0);
    if (!q) {
      const refs = await sql`SELECT COUNT(*)::int AS n FROM part_cross_refs WHERE shop_id = ${shopId}`;
      const crossRefCount = Number((refs[0] as { n?: number | string } | undefined)?.n ?? 0);
      return { count, crossRefCount, matches: [] };
    }
    const state = await loadShopForUser(user);
    const split = splitBrandQuery(q);
    const allowPrefix = split.key.length >= 2;
    const allowText = split.text.length >= 3;
    const rows = await sql.query(
      `SELECT part_number, description, short_description, dealer_cost::float AS dealer_cost, list_price::float AS list_price, vendor_id, upc, category,
              pack_qty::float AS pack_qty, superseded_by, oem_brand, oem_part_number, discontinued, oem_from_description
       FROM price_book
       WHERE shop_id = $1 AND discontinued = FALSE AND (
         lower(part_number) = lower($7)
         OR regexp_replace(lower(part_number), '[- ]', '', 'g') = $2
         OR ($8 AND regexp_replace(lower(part_number), '[- ]', '', 'g') LIKE $3)
         OR ($9 AND (
           lower(description) LIKE $4
           OR lower(coalesce(short_description, '')) LIKE $4
           OR lower(coalesce(web_description, '')) LIKE $4
         ))
         OR (oem_from_description AND regexp_replace(lower(coalesce(oem_part_number, '')), '[- ]', '', 'g') = $2)
         OR EXISTS (
           SELECT 1 FROM part_cross_refs cr
           WHERE cr.shop_id = price_book.shop_id AND cr.vendor_id = price_book.vendor_id AND cr.vendor_part_number = price_book.part_number
             AND (cr.oem_part_key = $2 OR ($5 <> '' AND lower(cr.oem_brand) = $5 AND cr.oem_part_key = $6))
         )
       )
       ORDER BY (regexp_replace(lower(part_number), '[- ]', '', 'g') = $2) DESC, part_number
       LIMIT 8`,
      [shopId, split.key, `${split.key}%`, `%${split.text.toLowerCase().replace(/[%_]/g, "")}%`, split.brand, split.brandKey, q, allowPrefix, allowText],
    );
    const found = rows as {
      part_number: string;
      description: string;
      short_description: string | null;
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
      oem_from_description: boolean;
    }[];
    const numbers = found.map((row) => row.part_number);
    const oemHits = numbers.length
      ? ((await sql.query(
          `SELECT vendor_id, vendor_part_number, oem_brand, oem_part_number
           FROM part_cross_refs
           WHERE shop_id = $1 AND vendor_part_number = ANY($2::text[])
             AND (oem_part_key = $3 OR ($4 <> '' AND lower(oem_brand) = $4 AND oem_part_key = $5))`,
          [shopId, numbers, split.key, split.brand, split.brandKey],
        )) as { vendor_id: string; vendor_part_number: string; oem_brand: string; oem_part_number: string }[])
      : [];
    const matches = found.map((row) => {
      const matchedOem = oemHits
        .filter((hit) => hit.vendor_id === row.vendor_id && hit.vendor_part_number === row.part_number)
        .map((hit) => ({ brand: hit.oem_brand, number: hit.oem_part_number }));
      const fallbackHit =
        matchedOem.length === 0 &&
        row.oem_from_description &&
        partKey(row.oem_part_number ?? "") === split.key &&
        row.oem_part_number
          ? [{ brand: row.oem_brand ?? "", number: row.oem_part_number }]
          : [];
      const oem = matchedOem.length ? matchedOem : fallbackHit;
      const key = partKey(row.part_number);
      return {
        partNumber: row.part_number,
        description: row.description,
        shortDescription: row.short_description,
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
        oemFromDescription: fallbackHit.length > 0,
        matchedOem: oem,
        exact: key === split.key || key === split.brandKey || oem.length > 0 || row.description.toLowerCase() === split.text.toLowerCase(),
      };
    });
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
    short_description: string;
    web_description: string;
    oem_from_description: boolean;
  }>();
  let skipped = 0;
  let blankPrices = 0;
  let discontinued = 0;
  for (const row of input.rows) {
    const partNumber = String(row.partNumber ?? "").trim().slice(0, 80);
    const costText = String(row.dealerCost ?? "").trim();
    const listText = String(row.listPrice ?? "").trim();
    if (!partNumber) {
      skipped += 1;
      if (!costText && !listText) blankPrices += 1;
      continue;
    }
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
      short_description: description,
      web_description: "",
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
      oem_from_description: Boolean(oem.part),
    });
  }
  const payload = [...ready.values()];
  if (payload.length === 0) return { added: 0, updated: 0, skipped, blankPrices, discontinued, errors };
  const counts = await withShopDb(user, async (sql, shopId) => {
    const result = await sql.query(
      `WITH incoming AS (
         SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(
           part_number text, description text, short_description text, web_description text, dealer_cost numeric, list_price numeric, upc text, category text, pack_qty numeric, superseded_by text,
           oem_brand text, oem_part_number text, discontinued boolean, truncated boolean, oem_from_description boolean
         )
       ),
       existing AS (
         SELECT part_number FROM price_book
         WHERE shop_id = $2 AND vendor_id = $3 AND part_number IN (SELECT part_number FROM incoming)
       ),
       upserted AS (
         INSERT INTO price_book (
           shop_id, vendor_id, part_number, description, short_description, web_description, dealer_cost, list_price, upc, category, pack_qty, superseded_by,
           oem_brand, oem_part_number, discontinued, truncated, oem_from_description
         )
         SELECT $2, $3, part_number, description, short_description, NULLIF(web_description, ''), dealer_cost, list_price, NULLIF(upc, ''), NULLIF(category, ''), pack_qty, NULLIF(superseded_by, ''),
           NULLIF(oem_brand, ''), NULLIF(oem_part_number, ''), COALESCE(discontinued, FALSE), COALESCE(truncated, FALSE), COALESCE(oem_from_description, FALSE)
         FROM incoming
         ON CONFLICT (shop_id, vendor_id, part_number) DO UPDATE SET
           description = CASE WHEN EXCLUDED.web_description IS NOT NULL THEN EXCLUDED.web_description ELSE EXCLUDED.short_description END,
           short_description = EXCLUDED.short_description,
           dealer_cost = EXCLUDED.dealer_cost,
           list_price = EXCLUDED.list_price,
           upc = EXCLUDED.upc,
           category = EXCLUDED.category,
           pack_qty = EXCLUDED.pack_qty,
           superseded_by = EXCLUDED.superseded_by,
           oem_brand = EXCLUDED.oem_brand,
           oem_part_number = EXCLUDED.oem_part_number,
           discontinued = EXCLUDED.discontinued,
           truncated = EXCLUDED.truncated,
           oem_from_description = EXCLUDED.oem_from_description
         RETURNING part_number
       )
       SELECT
         (SELECT COUNT(*)::int FROM upserted WHERE part_number NOT IN (SELECT part_number FROM existing)) AS added,
         (SELECT COUNT(*)::int FROM upserted WHERE part_number IN (SELECT part_number FROM existing)) AS updated`,
      [JSON.stringify(payload), shopId, vendorId],
    );
    await sql.query(
      `UPDATE price_book pb
       SET web_description = cr.web,
           description = cr.web,
           oem_from_description = FALSE,
           oem_brand = NULL,
           oem_part_number = NULL
       FROM (
         SELECT vendor_part_number, max(web_description) AS web
         FROM part_cross_refs
         WHERE shop_id = $1 AND vendor_id = $2 AND vendor_part_number = ANY($3::text[])
           AND coalesce(web_description, '') <> ''
         GROUP BY vendor_part_number
       ) cr
       WHERE pb.shop_id = $1 AND pb.vendor_id = $2 AND pb.part_number = cr.vendor_part_number`,
      [shopId, vendorId, payload.map((item) => item.part_number)],
    );
    const row = result[0] as { added?: number; updated?: number } | undefined;
    return { added: Number(row?.added ?? 0), updated: Number(row?.updated ?? 0) };
  });
  return { ...counts, skipped, blankPrices, discontinued, errors };
}

export type CrossRefInput = {
  row: number;
  vendorPartNumber: string;
  oemPartNumber: string;
  oemBrand: string;
  webDescription: string;
};

export async function importCrossRefBatch(
  user: { id: string; email: string },
  input: { vendorId?: string; vendorName?: string; rows: CrossRefInput[] },
): Promise<{ added: number; updated: number; skipped: number; errors: { row: number; message: string }[] }> {
  if (!Array.isArray(input.rows) || input.rows.length === 0) return { added: 0, updated: 0, skipped: 0, errors: [] };
  if (input.rows.length > BATCH_LIMIT) throw new Error(`Send at most ${BATCH_LIMIT} rows at a time.`);
  const vendorId = await vendorForImport(user, input.vendorId ?? "", input.vendorName ?? "");
  const ready = new Map<string, { vendor_part_number: string; oem_brand: string; oem_part_number: string; oem_part_key: string; web_description: string }>();
  let skipped = 0;
  const errors: { row: number; message: string }[] = [];
  for (const row of input.rows) {
    const vendorPartNumber = String(row.vendorPartNumber ?? "").trim().slice(0, 80);
    const oemPartNumber = String(row.oemPartNumber ?? "").trim().slice(0, 80);
    const oemBrand = String(row.oemBrand ?? "").trim().slice(0, 80);
    if (!vendorPartNumber || !oemPartNumber) {
      skipped += 1;
      errors.push({ row: row.row, message: "Missing vendor part # or OEM part #." });
      continue;
    }
    const id = `${vendorPartNumber}\n${oemBrand.toLowerCase()}\n${oemPartNumber.toLowerCase()}`;
    if (ready.has(id)) skipped += 1;
    ready.set(id, {
      vendor_part_number: vendorPartNumber,
      oem_brand: oemBrand,
      oem_part_number: oemPartNumber,
      oem_part_key: partKey(oemPartNumber),
      web_description: String(row.webDescription ?? "").trim().slice(0, 1000),
    });
  }
  const payload = [...ready.values()];
  if (payload.length === 0) return { added: 0, updated: 0, skipped, errors };
  const counts = await withShopDb(user, async (sql, shopId) => {
    const result = await sql.query(
      `WITH incoming AS (
         SELECT * FROM jsonb_to_recordset($1::jsonb) AS x(
           vendor_part_number text, oem_brand text, oem_part_number text, oem_part_key text, web_description text
         )
       ),
       existing AS (
         SELECT vendor_part_number, oem_brand, oem_part_number FROM part_cross_refs
         WHERE shop_id = $2 AND vendor_id = $3
           AND (vendor_part_number, oem_brand, oem_part_number) IN (SELECT vendor_part_number, oem_brand, oem_part_number FROM incoming)
       ),
       upserted AS (
         INSERT INTO part_cross_refs (shop_id, vendor_id, vendor_part_number, oem_brand, oem_part_number, oem_part_key, web_description)
         SELECT $2, $3, vendor_part_number, oem_brand, oem_part_number, oem_part_key, NULLIF(web_description, '')
         FROM incoming
         ON CONFLICT (shop_id, vendor_id, vendor_part_number, oem_brand, oem_part_number) DO UPDATE SET
           oem_part_key = EXCLUDED.oem_part_key,
           web_description = COALESCE(EXCLUDED.web_description, part_cross_refs.web_description)
         RETURNING vendor_part_number, oem_brand, oem_part_number
       )
       SELECT
         (SELECT COUNT(*)::int FROM upserted u WHERE NOT EXISTS (
           SELECT 1 FROM existing e WHERE e.vendor_part_number = u.vendor_part_number AND e.oem_brand = u.oem_brand AND e.oem_part_number = u.oem_part_number
         )) AS added,
         (SELECT COUNT(*)::int FROM upserted u WHERE EXISTS (
           SELECT 1 FROM existing e WHERE e.vendor_part_number = u.vendor_part_number AND e.oem_brand = u.oem_brand AND e.oem_part_number = u.oem_part_number
         )) AS updated`,
      [JSON.stringify(payload), shopId, vendorId],
    );
    await sql.query(
      `UPDATE price_book pb
       SET web_description = cr.web,
           description = cr.web,
           short_description = COALESCE(pb.short_description, pb.description),
           oem_from_description = FALSE,
           oem_brand = NULL,
           oem_part_number = NULL
       FROM (
         SELECT vendor_part_number, max(web_description) AS web
         FROM part_cross_refs
         WHERE shop_id = $1 AND vendor_id = $2 AND vendor_part_number = ANY($3::text[])
           AND coalesce(web_description, '') <> ''
         GROUP BY vendor_part_number
       ) cr
       WHERE pb.shop_id = $1 AND pb.vendor_id = $2 AND pb.part_number = cr.vendor_part_number`,
      [shopId, vendorId, [...new Set(payload.map((item) => item.vendor_part_number))]],
    );
    const row = result[0] as { added?: number; updated?: number } | undefined;
    return { added: Number(row?.added ?? 0), updated: Number(row?.updated ?? 0) };
  });
  return { ...counts, skipped, errors };
}

export async function priceBookDetail(user: { id: string; email: string }, partNumber: string) {
  const wanted = partNumber.trim();
  if (!wanted) return null;
  return withShopDb(user, async (sql, shopId) => {
    const parts = await sql.query(
      `SELECT part_number, description, short_description, web_description, dealer_cost::float AS dealer_cost, list_price::float AS list_price,
              vendor_id, discontinued, oem_from_description, oem_brand, oem_part_number
       FROM price_book
       WHERE shop_id = $1 AND regexp_replace(lower(part_number), '[- ]', '', 'g') = $2
       LIMIT 1`,
      [shopId, partKey(wanted)],
    );
    const part = parts[0] as {
      part_number: string;
      description: string;
      short_description: string | null;
      web_description: string | null;
      dealer_cost: number;
      list_price: number;
      vendor_id: string;
      discontinued: boolean;
      oem_from_description: boolean;
      oem_brand: string | null;
      oem_part_number: string | null;
    } | undefined;
    if (!part) return null;
    const state = await loadShopForUser(user);
    const refs = (await sql.query(
      `SELECT oem_brand, oem_part_number FROM part_cross_refs
       WHERE shop_id = $1 AND vendor_id = $2 AND vendor_part_number = $3
       ORDER BY oem_brand, oem_part_number`,
      [shopId, part.vendor_id, part.part_number],
    )) as { oem_brand: string; oem_part_number: string }[];
    const grouped = new Map<string, string[]>();
    for (const ref of refs) {
      const brand = ref.oem_brand || "Unknown";
      grouped.set(brand, [...(grouped.get(brand) ?? []), ref.oem_part_number]);
    }
    return {
      partNumber: part.part_number,
      description: part.description,
      shortDescription: part.short_description,
      sellPrice: sellPrice(Number(part.dealer_cost), Number(part.list_price), state.settings),
      discontinued: Boolean(part.discontinued),
      oemFromDescription: Boolean(part.oem_from_description) && refs.length === 0,
      fallbackOem: part.oem_from_description && part.oem_part_number ? { brand: part.oem_brand, number: part.oem_part_number } : null,
      crossRefs: [...grouped.entries()].map(([brand, numbers]) => ({ brand, numbers })),
    };
  });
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
