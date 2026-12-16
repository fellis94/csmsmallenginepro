import { defaultPartsLookupLinks, type Job, type ShopState, type Stage } from "@/lib/types";

const LEGACY_STAGE: Record<string, Stage> = {
  new: "new",
  quoted: "quoted",
  agreed: "scheduled",
  booked: "scheduled",
  scheduled: "scheduled",
  working: "working",
  done: "working",
  invoiced: "done",
  paid: "paid",
  lost: "lost",
};

function normalizeStage(job: Job): Stage {
  if (job.stage === "paid") return "paid";
  if (job.invoiceAmount != null) return job.payments.length > 0 && job.invoiceAmount <= job.payments.reduce((sum, payment) => sum + payment.amount, 0) ? "paid" : "done";
  if (job.stage === "done") return "working";
  return LEGACY_STAGE[job.stage] ?? "new";
}

function normalizeJob(job: Job): Job {
  return {
    ...job,
    stage: normalizeStage(job),
    scheduledDate: job.scheduledDate ?? null,
    scheduledTime: job.scheduledTime ?? null,
  };
}

export function normalizeShop(state: ShopState): ShopState {
  return {
    ...state,
    settings: {
      ...state.settings,
      partsLookupLinks: state.settings.partsLookupLinks ?? defaultPartsLookupLinks(),
      priceSource: state.settings.priceSource === "markup" ? "markup" : "list",
      markupPercent: Number.isFinite(state.settings.markupPercent) ? Math.max(0, state.settings.markupPercent ?? 0) : 0,
    },
    jobs: state.jobs.map(normalizeJob),
  };
}
