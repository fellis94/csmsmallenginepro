import { partKey } from "./part-key";

export type PriceCandidate = {
  partNumber: string;
  matchedOem?: { brand: string; number: string }[];
  exact?: boolean;
};

/** Hits that are the typed Rotary number or OEM number, ignoring dashes, spaces, and case. */
export function exactPriceHits<T extends PriceCandidate>(hits: T[], query: string): T[] {
  const key = partKey(query.trim());
  if (!key) return [];
  return hits.filter(
    (hit) =>
      partKey(hit.partNumber) === key ||
      (hit.matchedOem ?? []).some((oem) => partKey(`${oem.brand} ${oem.number}`) === key || partKey(oem.number) === key),
  );
}
