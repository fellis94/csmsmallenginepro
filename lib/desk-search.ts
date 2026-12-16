import { jobNumber } from "@/lib/lookups";
import { phoneDigits } from "@/lib/phone";
import type { ShopState } from "@/lib/types";

export type SearchHit = { href: string; title: string; detail: string };

export function searchShop(state: ShopState, query: string): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const digits = phoneDigits(needle);
  const hits: SearchHit[] = [];
  for (const customer of state.customers) {
    const phone = phoneDigits(customer.phone);
    if (customer.name.toLowerCase().includes(needle) || (digits.length >= 3 && phone.includes(digits))) {
      hits.push({ href: `/customers/${customer.id}`, title: customer.name, detail: customer.phone || "Customer" });
    }
  }
  for (const unit of state.equipment) {
    if (unit.serial.toLowerCase().includes(needle) || unit.model.toLowerCase().includes(needle) || unit.make.toLowerCase().includes(needle)) {
      hits.push({ href: `/equipment/${unit.id}`, title: `${unit.make} ${unit.model}`.trim(), detail: unit.serial || unit.type });
    }
  }
  for (const job of state.jobs) {
    const number = jobNumber(job).toLowerCase();
    if (job.title.toLowerCase().includes(needle) || job.id.toLowerCase().includes(needle) || number.includes(needle.replace(/\s/g, ""))) {
      hits.push({ href: `/pipeline/${job.id}`, title: job.title || "Job", detail: `Job ${jobNumber(job)}` });
    }
  }
  for (const part of state.parts) {
    if (part.partNumber.toLowerCase().includes(needle) || part.description.toLowerCase().includes(needle)) {
      hits.push({ href: "/inventory", title: part.partNumber, detail: part.description });
    }
  }
  return hits.slice(0, 8);
}
