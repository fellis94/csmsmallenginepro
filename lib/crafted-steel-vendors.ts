import "server-only";
import { isCraftedSteelOwner } from "@/lib/forrest";
import { craftedSteelVendors } from "@/lib/seed";
import type { ShopState } from "@/lib/types";

export { isCraftedSteelOwner };

/** Server-only. Do not import this module from a client component. */
export function applyCraftedSteelVendors(state: ShopState): ShopState {
  const ids = new Set(state.vendors.map((vendor) => vendor.id));
  const added = craftedSteelVendors.filter((vendor) => !ids.has(vendor.id));
  if (added.length === 0) return state;
  return { ...state, vendors: [...state.vendors, ...added] };
}
