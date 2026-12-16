import type { Part } from "@/lib/types";
import { manualAdapter } from "@/lib/vendors/manual";
import { rotaryAdapter } from "@/lib/vendors/rotary";
import type { PartHit, VendorAdapter } from "@/lib/vendors/types";

export type { PartHit, VendorAdapter } from "@/lib/vendors/types";

export function vendorAdapters(): VendorAdapter[] {
  return [rotaryAdapter, manualAdapter];
}

export async function searchCatalog(parts: Part[], query: string): Promise<PartHit[]> {
  const groups = await Promise.all(vendorAdapters().map((adapter) => adapter.search(query, parts)));
  return groups.flat().sort((a, b) => {
    if (a.vendorId === "rotary" && b.vendorId !== "rotary") return -1;
    if (b.vendorId === "rotary" && a.vendorId !== "rotary") return 1;
    return a.description.localeCompare(b.description);
  });
}
