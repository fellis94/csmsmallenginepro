import type { Part } from "@/lib/types";

export type AdapterId = "rotary" | "manual";

export type PartHit = {
  partId: string;
  vendorId: string;
  adapterId: AdapterId;
  adapterLabel: string;
  partNumber: string;
  description: string;
  category: string;
  dealerCost: number;
  listPrice: number;
  onHand: number;
  reorderPoint: number;
  reorderQty: number;
  leadTimeDays: number | null;
  sample: boolean;
};

export type VendorAdapter = {
  id: AdapterId;
  vendorId: string | null;
  label: string;
  search(query: string, catalog: Part[]): Promise<PartHit[]>;
};

export function toHit(part: Part, adapterId: AdapterId, adapterLabel: string): PartHit {
  return {
    partId: part.id,
    vendorId: part.vendorId,
    adapterId,
    adapterLabel,
    partNumber: part.partNumber,
    description: part.description,
    category: part.category,
    dealerCost: part.dealerCost,
    listPrice: part.listPrice,
    onHand: part.onHand,
    reorderPoint: part.reorderPoint,
    reorderQty: part.reorderQty,
    leadTimeDays: part.leadTimeDays,
    sample: part.sample,
  };
}

export function partMatches(part: Part, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return [part.partNumber, part.description, part.category, part.vendorId].join(" ").toLowerCase().includes(needle);
}
