import { round2 } from "@/lib/format";
import type { Flip, Job, JobPart, PurchaseOrder, Settings, ShopState } from "@/lib/types";

export type QuoteMath = {
  labor: number;
  trip: number;
  service: number;
  minimumApplied: boolean;
  serviceBilled: number;
  partsBilled: number;
  partsCost: number;
  partsMargin: number;
  total: number;
};

export function priceQuote(job: Pick<Job, "laborHours" | "parts">, settings: Settings): QuoteMath {
  const labor = round2(job.laborHours * settings.laborRate);
  const trip = round2(settings.tripFee);
  const service = round2(labor + trip);
  const minimumApplied = service < settings.minimumCharge;
  const serviceBilled = minimumApplied ? round2(settings.minimumCharge) : service;
  const partsBilled = round2(job.parts.reduce((sum, part) => sum + part.qty * part.unitPrice, 0));
  const partsCost = round2(job.parts.reduce((sum, part) => sum + part.qty * part.unitCost, 0));
  return {
    labor,
    trip,
    service,
    minimumApplied,
    serviceBilled,
    partsBilled,
    partsCost,
    partsMargin: round2(partsBilled - partsCost),
    total: round2(serviceBilled + partsBilled),
  };
}

export function refreshQuote(job: Job, settings: Settings): Job {
  if (job.invoiceAmount != null) return job;
  if (job.stage === "new" && job.laborHours === 0 && job.parts.length === 0) {
    return job.quotedAmount == null ? job : { ...job, quotedAmount: null };
  }
  const total = priceQuote(job, settings).total;
  return job.quotedAmount === total ? job : { ...job, quotedAmount: total };
}

export function jobBalance(job: Job): number {
  const invoiced = job.invoiceAmount ?? 0;
  const paid = job.payments.reduce((sum, payment) => sum + payment.amount, 0);
  return round2(invoiced - paid);
}

export function jobPartsCost(parts: JobPart[]): number {
  return round2(parts.reduce((sum, part) => sum + part.qty * part.unitCost, 0));
}

export function poTotal(order: PurchaseOrder): number {
  const lines = order.lines.reduce((sum, line) => sum + line.qty * line.unitCost, 0);
  return round2(lines + order.freight);
}

export function flipEconomics(flip: Flip, laborRate: number) {
  const partsCost = round2(flip.parts.reduce((sum, part) => sum + part.qty * part.unitCost, 0));
  const labor = round2(flip.laborHours * laborRate);
  const invested = round2(flip.purchaseCost + partsCost + labor);
  return {
    partsCost,
    labor,
    invested,
    profit: flip.salePrice == null ? null : round2(flip.salePrice - invested),
    potential: flip.listedPrice == null ? null : round2(flip.listedPrice - invested),
  };
}

export type AgingBucket = "current" | "mid" | "old";

export function arAging(state: ShopState, today: string) {
  const buckets: Record<AgingBucket, number> = { current: 0, mid: 0, old: 0 };
  const rows: { job: Job; balance: number; days: number; bucket: AgingBucket }[] = [];
  for (const job of state.jobs) {
    const balance = jobBalance(job);
    if (balance <= 0.009 || !job.invoiceDate) continue;
    const days = Math.max(0, Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${job.invoiceDate}T00:00:00Z`)) / 86400000));
    const bucket: AgingBucket = days <= 15 ? "current" : days <= 30 ? "mid" : "old";
    buckets[bucket] = round2(buckets[bucket] + balance);
    rows.push({ job, balance, days, bucket });
  }
  rows.sort((a, b) => b.days - a.days);
  return {
    buckets,
    total: round2(buckets.current + buckets.mid + buckets.old),
    rows,
  };
}

export type PeriodReport = {
  start: string;
  end: string;
  collected: number;
  partsBilled: number;
  partsCost: number;
  partsMargin: number;
  jobGrossProfit: number;
  flipProfit: number;
  vendorSpend: number;
};

export function periodReport(state: ShopState, start: string, end: string): PeriodReport {
  let collected = 0;
  let partsBilled = 0;
  let partsCost = 0;
  for (const job of state.jobs) {
    const invoice = job.invoiceAmount;
    if (invoice == null || invoice <= 0) continue;
    const quote = priceQuote(job, state.settings);
    for (const payment of job.payments) {
      if (payment.date < start || payment.date > end) continue;
      const share = payment.amount / invoice;
      collected += payment.amount;
      partsBilled += quote.partsBilled * share;
      partsCost += quote.partsCost * share;
    }
  }
  collected = round2(collected);
  partsBilled = round2(partsBilled);
  partsCost = round2(partsCost);

  let flipProfit = 0;
  for (const flip of state.flips) {
    if (flip.stage !== "sold" || !flip.soldOn) continue;
    if (flip.soldOn < start || flip.soldOn > end) continue;
    const profit = flipEconomics(flip, state.settings.laborRate).profit;
    if (profit != null) flipProfit += profit;
  }

  let vendorSpend = 0;
  for (const order of state.purchaseOrders) {
    if (order.status === "draft") continue;
    const date = order.receivedOn ?? order.sentOn;
    if (!date || date < start || date > end) continue;
    vendorSpend += poTotal(order);
  }

  return {
    start,
    end,
    collected,
    partsBilled,
    partsCost,
    partsMargin: round2(partsBilled - partsCost),
    jobGrossProfit: round2(collected - partsCost),
    flipProfit: round2(flipProfit),
    vendorSpend: round2(vendorSpend),
  };
}

export function vendorSpendRows(state: ShopState): { month: string; vendorId: string; total: number }[] {
  const totals = new Map<string, number>();
  for (const order of state.purchaseOrders) {
    if (order.status === "draft") continue;
    const date = order.receivedOn ?? order.sentOn;
    if (!date) continue;
    const key = `${date.slice(0, 7)}|${order.vendorId}`;
    totals.set(key, round2((totals.get(key) ?? 0) + poTotal(order)));
  }
  return Array.from(totals.entries()).map(([key, total]) => {
      const [month, vendorId] = key.split("|");
      return { month, vendorId, total };
    })
    .sort((a, b) => b.month.localeCompare(a.month) || a.vendorId.localeCompare(b.vendorId));
}

export function agreedBooked(state: ShopState) {
  const jobs = state.jobs.filter((job) => job.stage === "scheduled" || job.stage === "working");
  const total = round2(jobs.reduce((sum, job) => sum + priceQuote(job, state.settings).total, 0));
  return { jobs, total };
}

export function lowStock(state: ShopState) {
  return state.parts.filter((part) => part.onHand <= part.reorderPoint);
}

export function collectedBetween(state: ShopState, start: string, end: string): number {
  return round2(
    state.jobs.reduce(
      (sum, job) =>
        sum + job.payments.reduce((paid, payment) => (payment.date >= start && payment.date <= end ? paid + payment.amount : paid), 0),
      0,
    ),
  );
}
