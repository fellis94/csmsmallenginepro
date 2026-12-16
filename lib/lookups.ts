import { daysBetween } from "@/lib/format";
import type { Customer, Equipment, Job, ShopState } from "@/lib/types";

export function jobNumber(job: { id: string }): string {
  return job.id.replace(/^job_/, "").slice(0, 8).toUpperCase();
}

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
  const year = item.year ? `${item.year} ` : "";
  return `${year}${item.make} ${item.model}`.trim();
}

export function serviceDate(job: Job): string | null {
  return job.completedOn ?? job.invoiceDate;
}

export function jobsForUnit(state: ShopState, equipmentId: string): Job[] {
  return state.jobs
    .filter((job) => job.equipmentIds.includes(equipmentId))
    .sort((a, b) => (serviceDate(b) ?? b.createdOn).localeCompare(serviceDate(a) ?? a.createdOn));
}

export function lastServiceForUnit(state: ShopState, equipmentId: string): string | null {
  const dates = jobsForUnit(state, equipmentId).map((job) => serviceDate(job)).filter((date): date is string => Boolean(date));
  dates.sort();
  return dates.at(-1) ?? null;
}

export function searchEquipment(state: ShopState, query: string): Equipment[] {
  const needle = query.trim().toLowerCase();
  const units = [...state.equipment].sort((a, b) => equipmentLabel(a).localeCompare(equipmentLabel(b)));
  if (!needle) return units;
  return units.filter((item) => item.serial.toLowerCase().includes(needle) || item.model.toLowerCase().includes(needle));
}

export function lastServiceDate(state: ShopState, customerId: string): string | null {
  const dates = state.equipment
    .filter((item) => item.customerId === customerId)
    .map((item) => lastServiceForUnit(state, item.id))
    .filter((date): date is string => Boolean(date));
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
