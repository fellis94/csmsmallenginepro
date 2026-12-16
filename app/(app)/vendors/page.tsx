"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel } from "@/components/shop-ui";
import { formatMonth, money, monthRange } from "@/lib/format";
import { vendorSpendRows } from "@/lib/money";

const statusLabel = {
  active: "Active",
  onboarding: "Onboarding",
  unconfirmed: "Unconfirmed",
  collections: "Collections",
} as const;

export default function VendorsPage() {
  const shop = useShop();
  const month = monthRange(shop.today).start.slice(0, 7);
  const spend = vendorSpendRows(shop.state);

  return (
    <div>
      <PageHeader
        title="Vendors"
        lede="The shop supplier list. Account numbers and reps are the real directory. Orders and prices in the demo are samples. Empower is still unconfirmed."
      />
      <div className="grid gap-4">
        {shop.state.vendors.map((vendor) => {
          const monthSpend = spend.filter((row) => row.vendorId === vendor.id && row.month === month).reduce((sum, row) => sum + row.total, 0);
          const orders = shop.state.purchaseOrders.filter((order) => order.vendorId === vendor.id);
          return (
            <Panel key={vendor.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/vendors/${vendor.id}`} className="text-lg font-semibold text-emerald-400 hover:text-emerald-300">
                      {vendor.name}
                    </Link>
                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">{statusLabel[vendor.status]}</span>
                    {vendor.confirmed ? null : <span className="rounded-full bg-amber-900/50 px-2 py-0.5 text-xs text-amber-200">Needs confirmation</span>}
                  </div>
                  {vendor.aliases.length ? <p className="mt-1 text-xs text-zinc-500">Also heard as {vendor.aliases.join(", ")}</p> : null}
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">{vendor.notes}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-zinc-500">This month</p>
                  <p className="text-lg font-semibold">{money(monthSpend)}</p>
                  <p className="text-zinc-500">{orders.length} sample orders</p>
                </div>
              </div>
              <dl className="mt-4 grid gap-2 text-sm text-zinc-300 md:grid-cols-3">
                <div>Account {vendor.accountNumber ?? "—"}</div>
                <div>{vendor.repName ?? "No rep on file"}</div>
                <div>{vendor.terms}</div>
              </dl>
            </Panel>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-zinc-500">Month shown is {formatMonth(month)}.</p>
    </div>
  );
}
