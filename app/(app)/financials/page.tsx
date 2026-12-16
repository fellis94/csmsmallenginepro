"use client";

import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel, Stat } from "@/components/shop-ui";
import { formatMonth, formatShort, money, monthRange, recentMonths, recentWeeks, weekRange } from "@/lib/format";
import { vendorName } from "@/lib/lookups";
import { arAging, periodReport, vendorSpendRows } from "@/lib/money";

export default function FinancialsPage() {
  const shop = useShop();
  const week = weekRange(shop.today);
  const month = monthRange(shop.today);
  const thisWeek = periodReport(shop.state, week.start, week.end);
  const thisMonth = periodReport(shop.state, month.start, month.end);
  const aging = arAging(shop.state, shop.today);
  const weeks = recentWeeks(shop.today, 4);
  const months = recentMonths(shop.today, 3);
  const spend = vendorSpendRows(shop.state);

  return (
    <div>
      <PageHeader
        title="Financials"
        lede="Collected revenue, what customers still owe, what parts made, and what went out to vendors. Job gross profit is money collected minus the cost of the parts on those payments. Labor and the trip fee stay in the profit. Vendor spend is purchase orders, including parts still on the shelf, so it is not subtracted again."
      />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Collected this week" value={money(thisWeek.collected)} detail={`${formatShort(week.start)} – ${formatShort(week.end)}`} />
        <Stat label="Job gross profit this week" value={money(thisWeek.jobGrossProfit)} detail={`Parts margin ${money(thisWeek.partsMargin)}`} />
        <Stat label="Collected this month" value={money(thisMonth.collected)} detail={formatMonth(month.start.slice(0, 7))} />
        <Stat label="Accounts receivable" value={money(aging.total)} detail="Open invoice balances" />
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">By week</h2>
      <ReportTable
        rows={weeks.map((range, index) => ({
          label: index === 0 ? `This week · ${formatShort(range.start)} – ${formatShort(range.end)}` : `${formatShort(range.start)} – ${formatShort(range.end)}`,
          report: periodReport(shop.state, range.start, range.end),
        }))}
      />

      <h2 className="mb-3 mt-8 text-lg font-semibold">By month</h2>
      <ReportTable
        rows={months.map((range, index) => ({
          label: index === 0 ? `This month · ${formatMonth(range.key)}` : formatMonth(range.key),
          report: periodReport(shop.state, range.start, range.end),
        }))}
      />

      <h2 className="mb-3 mt-8 text-lg font-semibold">Vendor spend by month</h2>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Month</th>
              <th className="px-4 py-3 font-medium">Vendor</th>
              <th className="px-4 py-3 text-right font-medium">Spend</th>
            </tr>
          </thead>
          <tbody>
            {spend.map((row) => (
              <tr key={`${row.month}-${row.vendorId}`} className="border-b border-zinc-800/80">
                <td className="px-4 py-3">{formatMonth(row.month)}</td>
                <td className="px-4 py-3">{vendorName(shop.state, row.vendorId)}</td>
                <td className="px-4 py-3 text-right">{money(row.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <p className="mt-3 text-xs text-zinc-500">Draft purchase orders are not spend. Sent and received orders are, on the sent or received date. Flip profit is shown beside job profit and is not inside the parts margin.</p>
    </div>
  );
}

function ReportTable({ rows }: { rows: { label: string; report: ReturnType<typeof periodReport> }[] }) {
  return (
    <Panel className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-zinc-500">
          <tr className="border-b border-zinc-800">
            <th className="px-4 py-3 font-medium">Period</th>
            <th className="px-4 py-3 text-right font-medium">Collected</th>
            <th className="px-4 py-3 text-right font-medium">Parts billed</th>
            <th className="px-4 py-3 text-right font-medium">Parts cost</th>
            <th className="px-4 py-3 text-right font-medium">Parts margin</th>
            <th className="px-4 py-3 text-right font-medium">Job profit</th>
            <th className="px-4 py-3 text-right font-medium">Flip profit</th>
            <th className="px-4 py-3 text-right font-medium">Vendor spend</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-zinc-800/80">
              <td className="px-4 py-3">{row.label}</td>
              <td className="px-4 py-3 text-right">{money(row.report.collected)}</td>
              <td className="px-4 py-3 text-right">{money(row.report.partsBilled)}</td>
              <td className="px-4 py-3 text-right">{money(row.report.partsCost)}</td>
              <td className="px-4 py-3 text-right">{money(row.report.partsMargin)}</td>
              <td className="px-4 py-3 text-right">{money(row.report.jobGrossProfit)}</td>
              <td className="px-4 py-3 text-right">{money(row.report.flipProfit)}</td>
              <td className="px-4 py-3 text-right">{money(row.report.vendorSpend)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  );
}
