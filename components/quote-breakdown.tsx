import { money } from "@/lib/format";
import { priceQuote } from "@/lib/money";
import type { Job, Settings } from "@/lib/types";

export function QuoteBreakdown({ job, settings }: { job: Pick<Job, "laborHours" | "parts">; settings: Settings }) {
  const quote = priceQuote(job, settings);
  const rows = [
    [`Labor ${job.laborHours} hr × ${money(settings.laborRate)}`, money(quote.labor)],
    ["Trip fee", money(quote.trip)],
    [quote.minimumApplied ? `Minimum ${money(settings.minimumCharge)} used` : `Service (above ${money(settings.minimumCharge)} minimum)`, money(quote.serviceBilled)],
    ["Parts at list", money(quote.partsBilled)],
    ["Parts cost", money(quote.partsCost)],
    ["Parts margin", money(quote.partsMargin)],
  ];
  return (
    <div>
      <dl className="space-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between gap-4 text-zinc-300">
            <dt>{label}</dt>
            <dd className="font-medium text-white">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex items-center justify-between border-t border-zinc-800 pt-3">
        <span className="text-sm text-zinc-400">Quote total</span>
        <span className="text-xl font-semibold text-emerald-400">{money(quote.total)}</span>
      </div>
    </div>
  );
}
