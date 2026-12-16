"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { CrossRefImport } from "@/components/crossref-import";
import { PriceImport } from "@/components/price-import";
import { PageHeader, Panel, SamplePill } from "@/components/shop-ui";
import { money } from "@/lib/format";
import { vendorName } from "@/lib/lookups";
import { lowStock } from "@/lib/money";

export default function InventoryPage() {
  const shop = useShop();
  const low = lowStock(shop.state);

  return (
    <div>
      <PageHeader
        title="Inventory"
        lede="On-hand parts stay on this page. A dealer price file is a separate price book for this shop: import it below, then type a part number on a job to fill the price."
      />
      <Panel className="mb-4 p-5">
        <PriceImport />
        <CrossRefImport />
      </Panel>
      <Panel className="mb-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Low stock</h2>
            <p className="mt-1 text-sm text-zinc-400">{low.length} parts are at or under the reorder point.</p>
          </div>
          <button type="button" onClick={() => shop.reorderLowStock()} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium">
            Add low stock to draft orders
          </button>
        </div>
        <ul className="mt-3 space-y-1 text-sm text-zinc-300">
          {low.map((part) => (
            <li key={part.id}>
              {part.description} · {part.onHand} on hand · reorder at {part.reorderPoint} · {vendorName(shop.state, part.vendorId)}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Part</th>
              <th className="px-4 py-3 font-medium">Vendor</th>
              <th className="px-4 py-3 text-right font-medium">Cost</th>
              <th className="px-4 py-3 text-right font-medium">List</th>
              <th className="px-4 py-3 text-right font-medium">On hand</th>
              <th className="px-4 py-3 text-right font-medium">Reorder at</th>
              <th className="px-4 py-3 text-right font-medium">Reorder qty</th>
            </tr>
          </thead>
          <tbody>
            {shop.state.parts.map((part) => (
              <tr key={part.id} className="border-b border-zinc-800/80">
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {part.description}
                    {part.sample ? <SamplePill /> : null}
                  </div>
                  <p className="font-mono text-xs text-zinc-500">{part.partNumber}</p>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/vendors/${part.vendorId}`} className="text-emerald-400">{vendorName(shop.state, part.vendorId)}</Link>
                </td>
                <td className="px-4 py-3 text-right">{money(part.dealerCost)}</td>
                <td className="px-4 py-3 text-right">{money(part.listPrice)}</td>
                <td className="px-4 py-3 text-right">
                  <CountInput value={part.onHand} onCommit={(onHand) => shop.updatePart(part.id, { onHand })} warn={part.onHand <= part.reorderPoint} />
                </td>
                <td className="px-4 py-3 text-right">
                  <CountInput value={part.reorderPoint} onCommit={(reorderPoint) => shop.updatePart(part.id, { reorderPoint })} />
                </td>
                <td className="px-4 py-3 text-right">
                  <CountInput value={part.reorderQty} onCommit={(reorderQty) => shop.updatePart(part.id, { reorderQty })} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

function CountInput({ value, onCommit, warn }: { value: number; onCommit: (value: number) => void; warn?: boolean }) {
  return (
    <input
      type="number"
      defaultValue={value}
      key={value}
      onBlur={(event) => {
        const next = Number(event.target.value);
        if (Number.isFinite(next) && next !== value) onCommit(next);
      }}
      className={`w-20 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-right outline-none focus:border-emerald-500 ${warn ? "text-amber-300" : ""}`}
    />
  );
}
