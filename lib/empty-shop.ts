import { SEED_VERSION, defaultPartsLookupLinks, type Settings, type ShopState } from "@/lib/types";

export function emptySettings(): Settings {
  return {
    shopName: "",
    laborRate: 0,
    tripFee: 0,
    minimumCharge: 0,
    weeklyGoal: 0,
    hoursLabel: "",
    serviceModel: "mobile",
    serviceArea: "",
    partsLookupLinks: defaultPartsLookupLinks(),
    priceSource: "list",
    markupPercent: 0,
  };
}

export function emptyShop(): ShopState {
  return {
    seedVersion: SEED_VERSION,
    settings: emptySettings(),
    customers: [],
    equipment: [],
    jobs: [],
    parts: [],
    vendors: [],
    purchaseOrders: [],
    flips: [],
    approvals: [],
  };
}
