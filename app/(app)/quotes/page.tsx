"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel, SamplePill, StagePill } from "@/components/shop-ui";
import { money } from "@/lib/format";
import { customerName } from "@/lib/lookups";
import { priceQuote } from "@/lib/money";

export default function QuotesPage() {
  const shop = useShop();
  const jobs = shop.state.jobs.filter((job) => job.invoiceAmount == null && job.stage !== "paid");

  return (
    <div>
      <PageHeader
        title="Quotes"
        lede={`Labor ${money(shop.state.settings.laborRate)}/hr plus a ${money(shop.state.settings.tripFee)} trip fee. The visit never prices under ${money(shop.state.settings.minimumCharge)}, then parts go on at list. Convert a quote when it is time to invoice.`}
      />
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Job</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 text-right font-medium">Labor</th>
              <th className="px-4 py-3 text-right font-medium">Parts</th>
              <th className="px-4 py-3 text-right font-medium">Margin</th>
              <th className="px-4 py-3 text-right font-medium">Total</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => {
              const quote = priceQuote(job, shop.state.settings);
              return (
                <tr key={job.id} className="border-b border-zinc-800/80">
                  <td className="px-4 py-3">
                    {customerName(shop.state, job.customerId)} {job.sample ? <SamplePill /> : null}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/pipeline/${job.id}`} className="text-emerald-400 hover:text-emerald-300">{job.title}</Link>
                  </td>
                  <td className="px-4 py-3"><StagePill stage={job.stage} /></td>
                  <td className="px-4 py-3 text-right">{money(quote.serviceBilled)}</td>
                  <td className="px-4 py-3 text-right">{money(quote.partsBilled)}</td>
                  <td className="px-4 py-3 text-right">{money(quote.partsMargin)}</td>
                  <td className="px-4 py-3 text-right font-medium">{money(quote.total)}</td>
                  <td className="px-4 py-3 text-right">
                    {job.stage === "new" ? null : (
                      <button type="button" onClick={() => shop.convertToInvoice(job.id)} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium">
                        Convert to invoice
                      </button>
                    )}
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
