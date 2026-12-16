import { daysBetween } from "@/lib/format";
import type { Customer, Equipment, ShopState } from "@/lib/types";

export function customerById(state: ShopState, id: string): Customer | undefined {
  return state.customers.find((customer) => customer.id === id);
}

export function customerName(state: ShopState, id: string): string {
  return customerById(state, id)?.name ?? "Unknown customer";
}

export function vendorName(state: ShopState, id: string): string {
  return state.vendors.find((vendor) => vendor.id === id)?.name ?? id;
}

export function equipmentById(state: ShopState, id: string | null): Equipment | undefined {
  if (!id) return undefined;
  return state.equipment.find((item) => item.id === id);
}

export function equipmentLabel(item: Equipment | undefined): string {
  if (!item) return "—";
  return `${item.brand} ${item.model}`;
}

export function lastServiceDate(state: ShopState, customerId: string): string | null {
  const dates: string[] = [];
  for (const item of state.equipment) {
    if (item.customerId === customerId && item.lastServiceDate) dates.push(item.lastServiceDate);
  }
  for (const job of state.jobs) {
    if (job.customerId !== customerId) continue;
    if (job.completedOn) dates.push(job.completedOn);
  }
  dates.sort();
  return dates.at(-1) ?? null;
}

export function needsSeasonalReminder(state: ShopState, customerId: string, today: string): boolean {
  const last = lastServiceDate(state, customerId);
  if (!last) return false;
  return daysBetween(last, today) >= 180;
}

export function openJobs(state: ShopState) {
  return state.jobs.filter((job) => job.invoiceAmount == null && job.stage !== "paid");
}
