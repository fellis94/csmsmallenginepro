"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel, PoPill, SamplePill } from "@/components/shop-ui";
import { formatDate, formatMonth, money } from "@/lib/format";
import { poTotal, vendorSpendRows } from "@/lib/money";

export default function VendorDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const shop = useShop();
  const vendor = shop.state.vendors.find((item) => item.id === id);
  if (!vendor) {
    return (
      <div>
        <PageHeader title="Vendor not found" />
        <Link href="/vendors" className="text-emerald-400">Back to vendors</Link>
      </div>
    );
  }
  const orders = shop.state.purchaseOrders.filter((order) => order.vendorId === vendor.id);
  const spend = vendorSpendRows(shop.state).filter((row) => row.vendorId === vendor.id);
  const facts = [
    ["Account", vendor.accountNumber],
    ["Program", vendor.program],
    ["How to order", vendor.orderHow],
    ["Rep", [vendor.repName, vendor.repPhone, vendor.repEmail].filter(Boolean).join(" · ") || null],
    ["Also", vendor.secondaryContact],
    ["Terms", vendor.terms],
    ["Minimum", vendor.minimumNote],
    ["Lead time", vendor.leadTime],
    ["Cutoff", vendor.cutoff],
    ["Shipping", vendor.shippingNote],
    ["Returns", vendor.returnsNote],
    ["Address", vendor.address],
  ].filter((entry): entry is [string, string] => Boolean(entry[1]));

  return (
    <div>
      <PageHeader title={vendor.name} lede={vendor.notes} />
      <div className="mb-4 flex flex-wrap gap-3 text-sm">
        {vendor.website ? (
          <a href={vendor.website} className="text-emerald-400" target="_blank" rel="noreferrer">{vendor.website.replace("https://", "")}</a>
        ) : null}
        <Link href="/orders" className="text-zinc-400">All orders</Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <h2 className="font-semibold">Directory</h2>
          <dl className="mt-3 space-y-2 text-sm">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
                <dd className="text-zinc-200">{value}</dd>
              </div>
            ))}
          </dl>
        </Panel>
        <Panel className="p-5">
          <h2 className="font-semibold">Spend by month</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {spend.length === 0 ? <li className="text-zinc-500">No sent or received orders.</li> : null}
            {spend.map((row) => (
              <li key={row.month} className="flex justify-between">
                <span>{formatMonth(row.month)}</span>
                <span>{money(row.total)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <h2 className="mb-3 mt-6 font-semibold">Orders</h2>
      <div className="space-y-3">
        {orders.map((order) => (
          <Panel key={order.id} className="p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{order.number}</span>
              <PoPill status={order.status} />
              {order.sample ? <SamplePill /> : null}
              <span className="ml-auto">{money(poTotal(order))}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">
              {formatDate(order.createdOn)}
              {order.sentOn ? ` · sent ${formatDate(order.sentOn)}` : ""}
              {order.receivedOn ? ` · received ${formatDate(order.receivedOn)}` : ""}
            </p>
            <ul className="mt-2 text-sm text-zinc-300">
              {order.lines.map((line) => (
                <li key={line.id}>{line.qty} × {line.description}</li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
    </div>
  );
}
