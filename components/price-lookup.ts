export type PriceHit = {
  partNumber: string;
  description: string;
  dealerCost: number;
  listPrice: number;
  sellPrice: number;
  vendorId: string;
  exact?: boolean;
  oemFromDescription?: boolean;
  matchedOem?: { brand: string; number: string }[];
};

export async function fillFromPriceBook(
  partNumber: string,
  vendors: { id: string; name: string }[],
  apply: {
    setDescription: (value: string) => void;
    setPrice: (value: string) => void;
    setCost: (value: string) => void;
    setVendorName: (value: string) => void;
  },
) {
  const query = partNumber.trim();
  if (query.length < 2) return null;
  const response = await fetch(`/api/shop/price-book?q=${encodeURIComponent(query)}`);
  if (!response.ok) return null;
  const body = (await response.json().catch(() => null)) as { matches?: PriceHit[] } | null;
  const hit = body?.matches?.find((item) => item.exact) ?? null;
  if (!hit) return null;
  apply.setDescription(hit.description);
  apply.setPrice(String(hit.sellPrice));
  apply.setCost(String(hit.dealerCost));
  const vendor = vendors.find((item) => item.id === hit.vendorId);
  if (vendor) apply.setVendorName(vendor.name);
  return hit;
}
