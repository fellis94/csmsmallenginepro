"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { MethodPill, PageHeader, Panel, StagePill, Stat } from "@/components/shop-ui";
import { daysBetween, formatDate, money } from "@/lib/format";
import { customerName } from "@/lib/lookups";
import { arAging, jobBalance } from "@/lib/money";
import { METHOD_LABEL, PAYMENT_METHODS, type PaymentMethod } from "@/lib/types";

export default function InvoicesPage() {
  const shop = useShop();
  const aging = arAging(shop.state, shop.today);
  const jobs = shop.state.jobs.filter((job) => job.stage !== "new" || job.quotedAmount != null);

  return (
    <div>
      <PageHeader title="Invoices" lede="One line per job: what was quoted, what was invoiced, what was paid, how it was paid, and how long it has been out." />
      <div className="mb-4 grid gap-4 md:grid-cols-4">
        <Stat label="Owed" value={money(aging.total)} />
        <Stat label="0–15 days" value={money(aging.buckets.current)} />
        <Stat label="16–30 days" value={money(aging.buckets.mid)} />
        <Stat label="31+ days" value={money(aging.buckets.old)} />
      </div>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 text-right font-medium">Quoted</th>
              <th className="px-4 py-3 text-right font-medium">Invoiced</th>
              <th className="px-4 py-3 text-right font-medium">Paid</th>
              <th className="px-4 py-3 font-medium">Paid date</th>
              <th className="px-4 py-3 font-medium">Method</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 text-right font-medium">Days out</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => {
              const paid = job.payments.reduce((sum, payment) => sum + payment.amount, 0);
              const last = [...job.payments].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
              const balance = jobBalance(job);
              const days = job.invoiceDate
                ? daysBetween(job.invoiceDate, balance > 0 ? shop.today : last?.date ?? shop.today)
                : null;
              return (
                <tr key={job.id} className="border-b border-zinc-800/80 align-top">
                  <td className="px-4 py-3">
                    <Link href={`/pipeline/${job.id}`} className="text-emerald-400 hover:text-emerald-300">{customerName(shop.state, job.customerId)}</Link>
                    <p className="text-xs text-zinc-500">{job.title}</p>
                  </td>
                  <td className="px-4 py-3"><StagePill stage={job.stage} /></td>
                  <td className="px-4 py-3 text-right">{job.quotedAmount == null ? "—" : money(job.quotedAmount)}</td>
                  <td className="px-4 py-3 text-right">{job.invoiceAmount == null ? "—" : money(job.invoiceAmount)}</td>
                  <td className="px-4 py-3 text-right">{paid ? money(paid) : "—"}</td>
                  <td className="px-4 py-3">{formatDate(last?.date)}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1">
                      {job.payments.length === 0 ? "—" : job.payments.map((payment) => <MethodPill key={payment.id} method={payment.method} />)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-zinc-400">{job.leadSource}</td>
                  <td className="px-4 py-3 text-right">{days == null ? "—" : days}</td>
                  <td className="px-4 py-3">
                    {balance > 0 ? (
                      <div className="flex flex-col gap-1">
                        {PAYMENT_METHODS.map((method) => (
                          <button key={method} type="button" onClick={() => shop.markPaid(job.id, method as PaymentMethod)} className="rounded-lg bg-zinc-800 px-2 py-1 text-left text-xs hover:bg-zinc-700">
                            Mark paid · {METHOD_LABEL[method]}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
