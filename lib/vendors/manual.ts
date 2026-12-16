import type { Part } from "@/lib/types";
import { partMatches, toHit, type PartHit, type VendorAdapter } from "@/lib/vendors/types";

/** Price-file adapter for every vendor that does not have its own API adapter yet. */
export const manualAdapter: VendorAdapter = {
  id: "manual",
  vendorId: null,
  label: "Manual price file",
  async search(query: string, catalog: Part[]): Promise<PartHit[]> {
    const dedicated = new Set(["rotary"]);
    return catalog
      .filter((part) => !dedicated.has(part.vendorId) && partMatches(part, query))
      .map((part) => toHit(part, "manual", "Manual price file"));
  },
};
