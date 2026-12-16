import assert from "node:assert/strict";
import test from "node:test";
import { setJobStage } from "./actions";
import { defaultSettings, SEED_VERSION, type Job, type ShopState, type Stage } from "./types";

const today = "2026-12-16";

function job(stage: Stage, patch: Partial<Job> = {}): Job {
  return {
    id: "job_1",
    customerId: "cust_1",
    equipmentIds: [],
    title: "Mower will not start",
    stage,
    leadSource: "Phone call",
    serviceAddress: "",
    nextReplyBy: "shop",
    nextReplySince: today,
    laborHours: 1,
    parts: [],
    quotedAmount: stage === "new" ? null : 160,
    invoiceAmount: null,
    invoiceDate: null,
    payments: [],
    notes: "",
    createdOn: "2026-12-01",
    completedOn: null,
    sample: false,
    ...patch,
  };
}

function shop(current: Job): ShopState {
  return {
    seedVersion: SEED_VERSION,
    settings: defaultSettings(),
    customers: [],
    equipment: [],
    jobs: [current],
    parts: [],
    vendors: [],
    purchaseOrders: [],
    flips: [],
    approvals: [],
  };
}

function only(state: ShopState): Job {
  const found = state.jobs[0];
  if (!found) throw new Error("missing job");
  return found;
}

test("scheduling from quoted records the day and leaves the quote in place", () => {
  const next = only(setJobStage(shop(job("quoted")), "job_1", "scheduled", today));
  assert.equal(next.stage, "scheduled");
  assert.equal(next.scheduledDate, today);
  assert.equal(next.quotedAmount, 160);
  assert.equal(next.nextReplyBy, "none");
});

test("scheduling keeps a date the owner already set", () => {
  const next = only(setJobStage(shop(job("quoted", { scheduledDate: "2026-12-20", scheduledTime: "09:00" })), "job_1", "scheduled", today));
  assert.equal(next.scheduledDate, "2026-12-20");
  assert.equal(next.scheduledTime, "09:00");
});

test("marking done writes the invoice and completed date", () => {
  const next = only(setJobStage(shop(job("working")), "job_1", "done", today));
  assert.equal(next.stage, "done");
  assert.equal(next.invoiceAmount, 160);
  assert.equal(next.invoiceDate, today);
  assert.equal(next.completedOn, today);
  assert.equal(next.payments.length, 0);
});

test("marking paid from quoted invoices the job and records the payment method", () => {
  const next = only(setJobStage(shop(job("quoted")), "job_1", "paid", today, "card"));
  assert.equal(next.stage, "paid");
  assert.equal(next.invoiceAmount, 160);
  assert.equal(next.invoiceDate, today);
  assert.equal(next.payments.length, 1);
  assert.equal(next.payments[0]?.method, "card");
  assert.equal(next.payments[0]?.amount, 160);
  assert.equal(next.payments[0]?.date, today);
});

test("marking paid from done adds a payment and keeps the invoice", () => {
  const open = job("done", { invoiceAmount: 160, invoiceDate: "2026-12-02", completedOn: "2026-12-02" });
  const next = only(setJobStage(shop(open), "job_1", "paid", today, "square"));
  assert.equal(next.stage, "paid");
  assert.equal(next.invoiceDate, "2026-12-02");
  assert.equal(next.invoiceAmount, 160);
  assert.equal(next.payments[0]?.method, "square");
});

test("a paid job is not pulled back to quoted", () => {
  const paid = job("paid", {
    invoiceAmount: 160,
    invoiceDate: "2026-12-02",
    payments: [{ id: "pay_1", amount: 160, method: "cash", date: "2026-12-02" }],
  });
  const next = setJobStage(shop(paid), "job_1", "quoted", today);
  assert.equal(only(next).stage, "paid");
  assert.equal(only(next).payments.length, 1);
});

test("starting a scheduled job uses the working step", () => {
  const next = only(setJobStage(shop(job("scheduled", { scheduledDate: today })), "job_1", "working", today));
  assert.equal(next.stage, "working");
  assert.equal(next.invoiceAmount, null);
  assert.equal(next.scheduledDate, today);
});

test("choosing the current stage does not add another payment", () => {
  const paid = job("paid", {
    invoiceAmount: 160,
    invoiceDate: today,
    payments: [{ id: "pay_1", amount: 160, method: "cash", date: today }],
  });
  const next = setJobStage(shop(paid), "job_1", "paid", today, "card");
  assert.equal(only(next).payments.length, 1);
  assert.equal(only(next).payments[0]?.method, "cash");
});
