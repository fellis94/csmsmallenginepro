import type { Part } from "@/lib/types";
import { partMatches, toHit, type PartHit, type VendorAdapter } from "@/lib/vendors/types";

/**
 * Rotary dealer lookup.
 *
 * TODO: Replace this sample catalog lookup with the real Rotary dealer API
 * when Forrest has access. Keep this adapter as the only call site — search,
 * ordering, and price refresh should go through `rotaryAdapter` so the API
 * can be dropped in without rewriting the shop screens.
 */
export const rotaryAdapter: VendorAdapter = {
  id: "rotary",
  vendorId: "rotary",
  label: "Rotary sample adapter",
  async search(query: string, catalog: Part[]): Promise<PartHit[]> {
    return catalog
      .filter((part) => part.vendorId === "rotary" && partMatches(part, query))
      .map((part) => toHit(part, "rotary", "Rotary sample adapter"));
  },
};
