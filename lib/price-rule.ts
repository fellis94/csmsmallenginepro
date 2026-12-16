import type { Settings } from "@/lib/types";

export function sellPrice(dealerCost: number, listPrice: number, settings: Pick<Settings, "priceSource" | "markupPercent">): number {
  if (settings.priceSource === "markup") {
    const percent = Number.isFinite(settings.markupPercent) ? Math.max(0, settings.markupPercent ?? 0) : 0;
    return Math.round((dealerCost * (1 + percent / 100) + Number.EPSILON) * 100) / 100;
  }
  return Math.round((listPrice + Number.EPSILON) * 100) / 100;
}
