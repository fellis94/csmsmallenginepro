import { defaultPartsLookupLinks, type Equipment, type PartsLookupLink, type Settings } from "@/lib/types";

export function lookupLinks(settings: Settings): PartsLookupLink[] {
  return settings.partsLookupLinks ?? defaultPartsLookupLinks();
}

export function partsLookupUrl(template: string, unit: Pick<Equipment, "make" | "model" | "serial" | "type" | "year">): string {
  const query = [unit.make, unit.model].filter(Boolean).join(" ").trim();
  const values: Record<string, string> = {
    make: unit.make,
    model: unit.model,
    serial: unit.serial,
    type: unit.type,
    year: unit.year ? String(unit.year) : "",
    query,
  };
  return template.replace(/\{(make|model|serial|type|year|query)\}/g, (_, key: string) => encodeURIComponent(values[key] ?? ""));
}
