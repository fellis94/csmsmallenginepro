import { SEED_VERSION, type ShopState } from "@/lib/types";

const LISTS = ["customers", "equipment", "jobs", "parts", "vendors", "purchaseOrders", "flips", "approvals"] as const;

export function isShopState(value: unknown): value is ShopState {
  if (!value || typeof value !== "object") return false;
  const record = value as ShopState;
  if (record.seedVersion !== SEED_VERSION) return false;
  if (!record.settings || record.settings.serviceModel !== "mobile") return false;
  if (typeof record.settings.laborRate !== "number" || typeof record.settings.tripFee !== "number") return false;
  if (typeof record.settings.minimumCharge !== "number") return false;
  return LISTS.every((key) => Array.isArray(record[key]));
}
