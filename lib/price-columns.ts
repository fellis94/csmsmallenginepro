export const PRICE_FIELDS = [
  { key: "partNumber", label: "Part #", required: true },
  { key: "description", label: "Description", required: false },
  { key: "dealerCost", label: "Dealer cost", required: false },
  { key: "listPrice", label: "List / retail price", required: false },
  { key: "upc", label: "UPC", required: false },
  { key: "category", label: "Category", required: false },
  { key: "packQty", label: "Pack qty", required: false },
  { key: "supersededBy", label: "Superseded by", required: false },
] as const;

export type PriceField = (typeof PRICE_FIELDS)[number]["key"];

const ALIASES: Record<PriceField, string[]> = {
  partNumber: ["part #", "part number", "part no", "part no.", "item", "item number", "item #", "item no", "item no.", "sku", "catalog number", "product code", "rotary #", "rotary number", "rotary part", "rotary part number", "mfg part", "partnumber"],
  description: ["description", "desc", "item description", "product description", "name"],
  dealerCost: ["dealer cost", "dealer price", "dealer", "cost", "net", "net price", "your cost", "your price", "unit cost", "wholesale", "rd100"],
  listPrice: ["list", "list price", "retail", "retail price", "msrp", "resale", "suggested price", "sell price", "sugg list", "suggested list"],
  upc: ["upc", "upc code", "barcode", "ean"],
  category: ["category", "product line", "line", "class", "group"],
  packQty: ["pack qty", "pack quantity", "std pack", "package qty", "pkg qty", "box qty", "pack"],
  supersededBy: ["superseded by", "superseded", "supersede", "replaced by", "replacement", "new part number", "new part"],
};

export function guessColumnMap(headers: string[]): Record<PriceField, string> {
  const used = new Set<number>();
  const map = Object.fromEntries(PRICE_FIELDS.map((field) => [field.key, ""])) as Record<PriceField, string>;
  for (const field of PRICE_FIELDS) {
    const aliases = ALIASES[field.key];
    const index = headers.findIndex((header, headerIndex) => {
      if (used.has(headerIndex)) return false;
      const name = header.trim().toLowerCase();
      return aliases.includes(name);
    });
    if (index >= 0) {
      used.add(index);
      map[field.key] = headers[index];
    }
  }
  return map;
}

export function parseMoney(value: string): number | null {
  const cleaned = value.trim().replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}

export const ROTARY_COLUMNS: Record<PriceField, string> = {
  partNumber: "Item",
  description: "Desc",
  dealerCost: "RD100",
  listPrice: "Sugg List",
  upc: "",
  category: "Class",
  packQty: "",
  supersededBy: "",
};

export function parseOptionalNumber(value: string): number | null {
  const cleaned = value.trim().replace(/[$,\s]/g, "");
  if (!cleaned) return null;
  const number = Number(cleaned);
  return Number.isFinite(number) ? number : null;
}
