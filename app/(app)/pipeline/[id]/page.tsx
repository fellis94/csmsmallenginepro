"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { EquipmentPicker, equipmentFromDraft, type UnitDraft } from "@/components/equipment-picker";
import { QuoteBreakdown } from "@/components/quote-breakdown";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, PoPill, SamplePill, StagePill, inputClass } from "@/components/shop-ui";
import { money } from "@/lib/format";
import { customerById, equipmentById, equipmentLabel, vendorName } from "@/lib/lookups";
import { jobBalance, poTotal } from "@/lib/money";
import { LEAD_SOURCES, METHOD_LABEL, PAYMENT_METHODS, STAGES, STAGE_LABEL, type PaymentMethod, type ReplyOwner, type Stage } from "@/lib/types";

export default function JobPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const shop = useShop();
  const job = shop.state.jobs.find((item) => item.id === id);
  if (!job) {
    return (
      <div>
        <PageHeader title="Job not found" />
        <Link href="/pipeline" className="text-emerald-400">Back to the pipeline</Link>
      </div>
    );
  }
  const customer = customerById(shop.state, job.customerId);
  const units = job.equipmentIds.map((id) => equipmentById(shop.state, id)).filter((item) => item != null);
  const locked = job.invoiceAmount != null;
  const balance = jobBalance(job);
  const orders = shop.state.purchaseOrders.filter((order) => order.lines.some((line) => line.jobId === job.id));

  return (
    <div>
      <PageHeader title={job.title} lede="One record carries the quote, the invoice, the payment, and the lead source." />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <StagePill stage={job.stage} />
        {job.sample ? <SamplePill /> : null}
        <Link href={`/customers/${job.customerId}`} className="text-sm text-emerald-400">{customer?.name}</Link>
        <span className="text-sm text-zinc-500">Billed to the customer</span>
        {units.map((unit) => (
          <Link key={unit.id} href={`/equipment/${unit.id}`} className="text-sm text-zinc-300">{equipmentLabel(unit)} · {unit.serial}</Link>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {STAGES.filter((stage) => stage !== "paid").map((stage) => (
          <button
            key={stage}
            type="button"
            disabled={locked && stage !== "invoiced"}
            onClick={() => shop.setJobStage(job.id, stage as Stage)}
            className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-200 disabled:opacity-40"
          >
            {STAGE_LABEL[stage]}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Panel className="space-y-3 p-5">
            <JobEquipment jobId={job.id} customerId={job.customerId} selected={job.equipmentIds} />
            <Field label="Problem">
              <input className={inputClass} value={job.title} onChange={(event) => shop.updateJob(job.id, { title: event.target.value })} />
            </Field>
            <Field label="Service address">
              <input className={inputClass} value={job.serviceAddress} onChange={(event) => shop.updateJob(job.id, { serviceAddress: event.target.value })} />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Lead source">
                <select className={inputClass} value={job.leadSource} onChange={(event) => shop.updateJob(job.id, { leadSource: event.target.value })}>
                  {LEAD_SOURCES.map((source) => (
                    <option key={source}>{source}</option>
                  ))}
                </select>
              </Field>
              <Field label="Labor hours">
                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  step="0.25"
                  value={job.laborHours}
                  disabled={locked}
                  onChange={(event) => shop.updateJob(job.id, { laborHours: Number(event.target.value) })}
                />
              </Field>
              <Field label="Who owes the next reply">
                <select className={inputClass} value={job.nextReplyBy} onChange={(event) => shop.updateJob(job.id, { nextReplyBy: event.target.value as ReplyOwner, nextReplySince: event.target.value === "none" ? null : job.nextReplySince ?? shop.today })}>
                  <option value="shop">Shop</option>
                  <option value="customer">Customer</option>
                  <option value="none">Nobody</option>
                </select>
              </Field>
              <Field label="Waiting since">
                <input className={inputClass} type="date" value={job.nextReplySince ?? ""} onChange={(event) => shop.updateJob(job.id, { nextReplySince: event.target.value || null })} />
              </Field>
            </div>
            <Field label="Notes">
              <textarea className={inputClass} rows={3} value={job.notes} onChange={(event) => shop.updateJob(job.id, { notes: event.target.value })} />
            </Field>
          </Panel>
          <Panel className="p-5">
            <h2 className="font-semibold">Parts on this job</h2>
            <p className="mt-1 text-sm text-zinc-400">Adding a part takes it off the shelf. Removing it puts it back. List price is what the customer pays.</p>
            <ul className="mt-3 divide-y divide-zinc-800 text-sm">
              {job.parts.length === 0 ? <li className="py-2 text-zinc-500">No parts yet. Add some from Parts search.</li> : null}
              {job.parts.map((part) => (
                <li key={part.id} className="flex items-center justify-between gap-3 py-2">
                  <span>{part.qty} × {part.description}</span>
                  <span className="flex items-center gap-3">
                    <span>{money(part.qty * part.unitPrice)}</span>
                    {locked ? null : (
                      <button type="button" className="text-zinc-400 hover:text-white" onClick={() => shop.removeJobPart(job.id, part.id)}>
                        Remove
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {locked ? null : (
              <AddPart jobId={job.id} />
            )}
          </Panel>
        </div>
        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="mb-3 font-semibold">Quote</h2>
            <p className="mb-3 text-sm text-zinc-400">
              Labor {money(shop.state.settings.laborRate)}/hr, {money(shop.state.settings.tripFee)} trip fee, {money(shop.state.settings.minimumCharge)} minimum. One mobile rate.
            </p>
            <QuoteBreakdown job={job} settings={shop.state.settings} />
            <div className="mt-4 flex flex-wrap gap-2">
              {locked ? (
                job.payments.length === 0 ? (
                  <button type="button" onClick={() => shop.reopenQuote(job.id)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm">
                    Reopen quote
                  </button>
                ) : null
              ) : (
                <button type="button" onClick={() => shop.convertToInvoice(job.id)} className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium">
                  Convert quote to invoice
                </button>
              )}
              <Link href="/search" className="rounded-xl border border-zinc-700 px-3 py-2 text-sm">Add from parts search</Link>
            </div>
          </Panel>
          <Panel className="p-5">
            <h2 className="font-semibold">Invoice and payment</h2>
            {job.invoiceAmount == null ? (
              <p className="mt-2 text-sm text-zinc-400">Not invoiced yet.</p>
            ) : (
              <div className="mt-3 space-y-2 text-sm">
                <p>Invoiced {money(job.invoiceAmount)} on {job.invoiceDate}</p>
                <p>Balance {money(balance)}</p>
                <ul className="space-y-1 text-zinc-300">
                  {job.payments.map((payment) => (
                    <li key={payment.id}>{money(payment.amount)} · {METHOD_LABEL[payment.method]} · {payment.date}</li>
                  ))}
                </ul>
                {balance > 0 ? (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {PAYMENT_METHODS.map((method) => (
                      <button key={method} type="button" onClick={() => shop.markPaid(job.id, method as PaymentMethod)} className="rounded-xl bg-zinc-800 px-3 py-1.5 text-sm hover:bg-zinc-700">
                        Mark paid · {METHOD_LABEL[method]}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-emerald-300">Paid in full.</p>
                )}
              </div>
            )}
          </Panel>
          <Panel className="p-5">
            <h2 className="font-semibold">Vendor orders</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {orders.length === 0 ? <li className="text-zinc-500">No purchase order is tied to this job.</li> : null}
              {orders.map((order) => (
                <li key={order.id} className="flex items-center justify-between gap-2">
                  <Link href="/orders" className="text-emerald-400">{order.number} · {vendorName(shop.state, order.vendorId)}</Link>
                  <span className="flex items-center gap-2"><PoPill status={order.status} />{money(poTotal(order))}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function JobEquipment({ jobId, customerId, selected }: { jobId: string; customerId: string; selected: string[] }) {
  const shop = useShop();
  const [draft, setDraft] = useState<UnitDraft | null>(null);
  const [warning, setWarning] = useState("");
  return (
    <div>
      <p className="text-sm text-zinc-400">The invoice is charged to the customer. These are the units that were worked on.</p>
      <EquipmentPicker customerId={customerId} selected={selected} onChange={(ids) => shop.setJobEquipment(jobId, ids, null)} draft={draft} onDraft={setDraft} />
      {draft ? (
        <button
          type="button"
          className="mt-2 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm"
          onClick={() => {
            const unit = equipmentFromDraft(customerId, draft, nid("eq"));
            if (!unit) {
              setWarning("Make, model, and serial number are required.");
              return;
            }
            shop.setJobEquipment(jobId, selected, unit);
            setDraft(null);
            setWarning("");
          }}
        >
          Save equipment on this job
        </button>
      ) : null}
      {warning ? <p className="mt-2 text-sm text-amber-300">{warning}</p> : null}
    </div>
  );
}

function AddPart({ jobId }: { jobId: string }) {
  const shop = useShop();
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const partId = String(data.get("partId") ?? "");
        const qty = Number(data.get("qty") ?? 1);
        if (partId) shop.addPartToJob(jobId, partId, qty);
        event.currentTarget.reset();
      }}
    >
      <select name="partId" className={`${inputClass} max-w-md`} defaultValue="" required>
        <option value="" disabled>Add a part from the price book</option>
        {shop.state.parts.map((part) => (
          <option key={part.id} value={part.id}>
            {part.partNumber} · {part.description} · {part.onHand} on hand
          </option>
        ))}
      </select>
      <input name="qty" type="number" min="1" defaultValue="1" className={`${inputClass} w-20`} />
      <button type="submit" className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium">Add to quote</button>
    </form>
  );
}
