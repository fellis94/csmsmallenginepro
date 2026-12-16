"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel, PoPill, SamplePill } from "@/components/shop-ui";
import { formatDate, money } from "@/lib/format";
import { customerName, vendorName } from "@/lib/lookups";
import { poTotal } from "@/lib/money";

export default function OrdersPage() {
  const shop = useShop();
  const orders = [...shop.state.purchaseOrders].sort((a, b) => b.createdOn.localeCompare(a.createdOn));

  return (
    <div>
      <PageHeader
        title="Purchase orders"
        lede="Each vendor has its own order. Draft, then Sent, then Received. Receiving a PO puts the quantity on the shelf. Parts search adds lines to the open draft for that vendor."
      />
      <div className="space-y-4">
        {orders.map((order) => {
          const vendor = shop.state.vendors.find((item) => item.id === order.vendorId);
          return (
            <Panel key={order.id} className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold">{order.number}</h2>
                    <PoPill status={order.status} />
                    {order.sample ? <SamplePill /> : null}
                  </div>
                  <p className="mt-1 text-sm text-zinc-400">
                    <Link href={`/vendors/${order.vendorId}`} className="text-emerald-400">{vendor?.name ?? order.vendorId}</Link>
                    {" · "}created {formatDate(order.createdOn)}
                    {order.sentOn ? ` · sent ${formatDate(order.sentOn)}` : ""}
                    {order.receivedOn ? ` · received ${formatDate(order.receivedOn)}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-semibold">{money(poTotal(order))}</p>
                  {order.status === "draft" ? (
                    <button type="button" onClick={() => shop.markPoSent(order.id)} className="mt-2 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-medium">
                      Mark sent
                    </button>
                  ) : null}
                  {order.status === "sent" ? (
                    <button type="button" onClick={() => shop.markPoReceived(order.id)} className="mt-2 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-medium">
                      Mark received
                    </button>
                  ) : null}
                </div>
              </div>
              {order.notes ? <p className="mt-3 text-sm text-zinc-500">{order.notes}</p> : null}
              <table className="mt-3 w-full text-sm">
                <tbody>
                  {order.lines.map((line) => {
                    const job = line.jobId ? shop.state.jobs.find((item) => item.id === line.jobId) : undefined;
                    return (
                      <tr key={line.id} className="border-t border-zinc-800">
                        <td className="py-2 font-mono text-xs">{line.partNumber}</td>
                        <td className="py-2">{line.description}</td>
                        <td className="py-2 text-right">{line.qty} × {money(line.unitCost)}</td>
                        <td className="py-2 text-right text-zinc-400">
                          {job ? <Link href={`/pipeline/${job.id}`} className="text-emerald-400">{customerName(shop.state, job.customerId)}</Link> : "Shelf / stock"}
                        </td>
                      </tr>
                    );
                  })}
                  {order.freight ? (
                    <tr className="border-t border-zinc-800">
                      <td className="py-2" colSpan={2}>Freight</td>
                      <td className="py-2 text-right">{money(order.freight)}</td>
                      <td />
                    </tr>
                  ) : null}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-zinc-500">Account {vendor?.accountNumber ?? "—"} · {vendorName(shop.state, order.vendorId)}</p>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
