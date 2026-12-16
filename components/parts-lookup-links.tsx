"use client";

import { useShop } from "@/components/shop-provider";
import { lookupLinks, partsLookupUrl } from "@/lib/parts-lookup";
import type { Equipment } from "@/lib/types";

export function PartsLookupLinks({ unit }: { unit: Equipment }) {
  const shop = useShop();
  const links = lookupLinks(shop.state.settings).filter((link) => link.name.trim() && link.urlTemplate.trim());
  if (!unit.make.trim() && !unit.model.trim()) {
    return <p className="text-sm text-zinc-500">Add the make and model to look up a parts diagram.</p>;
  }
  return (
    <div className="space-y-2">
      {links.map((link) => (
        <a
          key={link.id}
          href={partsLookupUrl(link.urlTemplate, unit)}
          target="_blank"
          rel="noreferrer"
          className="block rounded-2xl border border-zinc-700 px-4 py-4 text-center text-base font-semibold text-emerald-300 active:bg-zinc-800"
        >
          Look up parts diagram{links.length > 1 ? ` · ${link.name}` : ""}
        </a>
      ))}
    </div>
  );
}
