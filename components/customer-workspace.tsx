"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { EditableField } from "@/components/editable";
import { searchPriceBook, usePartSuggest } from "@/components/price-lookup";
import { exactPriceHits } from "@/lib/price-match";
import { PartsLookupLinks } from "@/components/parts-lookup-links";
import { useShop } from "@/components/shop-provider";
import { StageSelect } from "@/components/stage-select";
import { StagePill } from "@/components/shop-ui";
import { formatDate, money } from "@/lib/format";
import { equipmentLabel, jobNumber, jobsForUnit, lastServiceForUnit, serviceDate } from "@/lib/lookups";
import { jobBalance, priceQuote } from "@/lib/money";
import type { Customer, Equipment, Job, JobPart } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CustomerWorkspace({ customer, focusJobId }: { customer: Customer; focusJobId?: string }) {
  const shop = useShop();
  const router = useRouter();
  const units = shop.state.equipment.filter((item) => item.customerId === customer.id);
  const jobs = shop.state.jobs.filter((job) => job.customerId === customer.id);
  const focus = jobs.find((job) => job.id === focusJobId) ?? null;
  const [selectedId, setSelectedId] = useState(focus?.equipmentIds[0] ?? units[0]?.id ?? "");
  const selected = units.find((item) => item.id === selectedId) ?? units[0] ?? null;
  const spent = jobs.reduce((sum, job) => sum + job.payments.reduce((paid, payment) => paid + payment.amount, 0), 0);
  const owed = jobs.reduce((sum, job) => sum + jobBalance(job), 0);
  const latest = [...jobs].sort((a, b) => b.createdOn.localeCompare(a.createdOn))[0];

  return (
    <div className="space-y-4">
      <div className="grid items-start gap-4 xl:grid-cols-[320px_1fr]">
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Customer</p>
          <div className="mt-3 space-y-3">
            <EditableField label="Name" required value={customer.name} onSave={(next) => { shop.updateCustomer(customer.id, { name: next }); return null; }} />
            <EditableField label="Phone" value={customer.phone} onSave={(next) => { shop.updateCustomer(customer.id, { phone: next }); return null; }} />
            <EditableField label="Email" value={customer.email} onSave={(next) => { shop.updateCustomer(customer.id, { email: next }); return null; }} />
            <EditableField label="Address" value={customer.address} onSave={(next) => { shop.updateCustomer(customer.id, { address: next }); return null; }} />
            <EditableField label="Notes" kind="textarea" value={customer.notes} onSave={(next) => { shop.updateCustomer(customer.id, { notes: next }); return null; }} />
            <div>
              <p className="text-xs font-medium text-zinc-500">Lead source</p>
              {latest ? (
                <EditableField
                  label="Latest job"
                  value={latest.leadSource}
                  onSave={(next) => {
                    if (!next.trim()) return "Lead source is required.";
                    shop.updateJob(latest.id, { leadSource: next.trim() });
                    return null;
                  }}
                />
              ) : (
                <p className="text-sm text-zinc-400">No jobs yet.</p>
              )}
            </div>
            <p className="text-sm text-zinc-300">Total spent {money(spent)}</p>
            <p className="text-sm text-zinc-300">Balance owed {money(owed)}</p>
          </div>
        </section>
        <section className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            {units.map((unit) => (
              <button
                key={unit.id}
                type="button"
                onClick={() => setSelectedId(unit.id)}
                className={cn("rounded-2xl border p-4 text-left", selected?.id === unit.id ? "border-emerald-600 bg-zinc-900" : "border-zinc-800 bg-zinc-950")}
              >
                <p className="font-semibold">{equipmentLabel(unit)}</p>
                <p className="text-sm text-zinc-400">{unit.type || "Equipment"}{unit.year ? ` · ${unit.year}` : ""}</p>
                <p className="text-sm text-zinc-400">Serial {unit.serial || "—"}</p>
                <p className="text-sm text-zinc-500">Last service {formatDate(lastServiceForUnit(shop.state, unit.id))}</p>
              </button>
            ))}
          </div>
          {selected ? <MachineEditor unit={selected} /> : <p className="text-sm text-zinc-500">No machines yet.</p>}
          {selected ? (
            <div className="rounded-2xl border border-zinc-800 p-4">
              <h2 className="mb-3 font-semibold">Service history</h2>
              <History jobs={jobsForUnit(shop.state, selected.id)} />
            </div>
          ) : null}
        </section>
      </div>
      {focus ? <JobEditor job={focus} units={units} onDeleted={() => router.push("/pipeline")} /> : <Activity jobs={jobs} />}
    </div>
  );
}

function MachineEditor({ unit }: { unit: Equipment }) {
  const shop = useShop();
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-semibold">{equipmentLabel(unit)}</h2>
        <div className="w-64"><PartsLookupLinks unit={unit} /></div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <EditableField label="Type" value={unit.type} onSave={(next) => { shop.updateEquipment(unit.id, { type: next }); return null; }} />
        <EditableField label="Make" required value={unit.make} onSave={(next) => { if (!next.trim()) return "Make is required."; shop.updateEquipment(unit.id, { make: next }); return null; }} />
        <EditableField label="Model" required value={unit.model} onSave={(next) => { if (!next.trim()) return "Model is required."; shop.updateEquipment(unit.id, { model: next }); return null; }} />
        <EditableField label="Serial" value={unit.serial} onSave={(next) => { shop.updateEquipment(unit.id, { serial: next }); return null; }} />
        <EditableField
          label="Year"
          kind="number"
          value={unit.year ? String(unit.year) : ""}
          onSave={(next) => {
            if (!next.trim()) {
              shop.updateEquipment(unit.id, { year: null });
              return null;
            }
            const year = Number(next);
            if (!Number.isInteger(year) || year < 1900 || year > 2100) return "Enter a year between 1900 and 2100.";
            shop.updateEquipment(unit.id, { year });
            return null;
          }}
        />
      </div>
    </div>
  );
}

function History({ jobs }: { jobs: Job[] }) {
  if (jobs.length === 0) return <p className="text-sm text-zinc-500">No service on this machine yet.</p>;
  return (
    <ul className="space-y-3">
      {jobs.map((job) => (
        <li key={job.id} className="rounded-xl border border-zinc-800 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <Link href={`/pipeline/${job.id}`} className="font-medium text-emerald-400">{job.title}</Link>
            <StagePill stage={job.stage} />
          </div>
          <p className="mt-1 text-zinc-400">{formatDate(serviceDate(job) ?? job.createdOn)} · labor {job.laborHours} hr</p>
          <p className="text-zinc-400">{job.invoiceAmount == null ? "Not invoiced" : `Invoice ${money(job.invoiceAmount)}`}</p>
          {job.parts.length ? <p className="text-zinc-500">{job.parts.map((part) => `${part.qty} × ${part.description}`).join(", ")}</p> : null}
        </li>
      ))}
    </ul>
  );
}

function Activity({ jobs }: { jobs: Job[] }) {
  const events = jobs.flatMap((job) => timeline(job)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <section className="rounded-2xl border border-zinc-800 p-4">
      <h2 className="mb-3 font-semibold">Activity</h2>
      {events.length === 0 ? <p className="text-sm text-zinc-500">No jobs yet.</p> : null}
      <ul className="space-y-2 text-sm">
        {events.map((event) => (
          <li key={event.id} className="flex justify-between gap-3">
            <Link href={event.href} className="text-zinc-200 hover:text-emerald-300">{event.label}</Link>
            <span className="text-zinc-500">{formatDate(event.date)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function JobEditor({ job, units, onDeleted }: { job: Job; units: Equipment[]; onDeleted: () => void }) {
  const shop = useShop();
  const [machineId, setMachineId] = useState(job.equipmentIds[0] ?? "");
  const total = job.invoiceAmount ?? priceQuote(job, shop.state.settings).total;
  return (
    <section className="rounded-2xl border border-zinc-800 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs text-zinc-500">Job {jobNumber(job)}</p>
          <h2 className="text-xl font-semibold">{job.title}</h2>
        </div>
        <div className="w-44">
          <StageSelect jobId={job.id} stage={job.stage} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <EditableField label="Problem" required value={job.title} onSave={(next) => { if (!next.trim()) return "Problem is required."; shop.updateJob(job.id, { title: next }); return null; }} />
        <EditableField label="Labor hours" kind="number" value={String(job.laborHours)} onSave={(next) => { shop.updateJob(job.id, { laborHours: Number(next) }); return null; }} />
        <EditableField label="Scheduled date" value={job.scheduledDate ?? ""} onSave={(next) => { shop.updateJob(job.id, { scheduledDate: next || null }); return null; }} />
        <EditableField label="Notes" kind="textarea" value={job.notes} onSave={(next) => { shop.updateJob(job.id, { notes: next }); return null; }} />
        <div>
          <p className="text-xs font-medium text-zinc-500">Machine on this job</p>
          <div className="mt-1 flex gap-2">
            <select value={machineId} onChange={(event) => setMachineId(event.target.value)} className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm">
              <option value="">None</option>
              {units.map((unit) => <option key={unit.id} value={unit.id}>{equipmentLabel(unit)}</option>)}
            </select>
            <button type="button" className="rounded-xl bg-emerald-600 px-3 py-2 text-sm" onClick={() => shop.setJobEquipment(job.id, machineId ? [machineId] : [], null)}>Save</button>
          </div>
        </div>
        <p className="text-sm text-zinc-300">Total {money(total)} · owed {money(jobBalance(job))}</p>
      </div>
      <div className="mt-4 space-y-2">
        {job.parts.map((part) => <LineEditor key={part.id} job={job} part={part} />)}
        <AddLine jobId={job.id} locked={job.stage === "paid"} />
      </div>
      <div className="mt-4">
        <h3 className="mb-2 text-sm font-semibold">Timeline</h3>
        <ul className="space-y-1 text-sm text-zinc-400">
          {timeline(job).map((event) => <li key={event.id}>{formatDate(event.date)} · {event.label}</li>)}
        </ul>
      </div>
      <button
        type="button"
        className="mt-4 rounded-xl border border-red-900 px-3 py-2 text-sm text-red-300"
        onClick={() => {
          if (window.confirm("Delete this job?")) {
            shop.deleteJob(job.id);
            onDeleted();
          }
        }}
      >
        Delete job
      </button>
    </section>
  );
}

function LineEditor({ job, part }: { job: Job; part: JobPart }) {
  const shop = useShop();
  const locked = job.stage === "paid";
  return (
    <div className="grid gap-2 rounded-xl border border-zinc-800 p-3 md:grid-cols-5">
      <EditableField label="Part #" value={part.partNumber} onSave={(next) => {
        if (locked) return "Paid jobs stay as they were.";
        void (async () => {
          const hits = exactPriceHits(await searchPriceBook(next), next);
          if (hits.length === 1) {
            shop.updateJobLine(job.id, part.id, {
              partNumber: hits[0].partNumber,
              description: hits[0].description,
              unitPrice: hits[0].sellPrice,
              unitCost: hits[0].dealerCost,
            });
            return;
          }
          shop.updateJobLine(job.id, part.id, { partNumber: next });
        })();
        return null;
      }} />
      <EditableField label="Description" required value={part.description} onSave={(next) => { if (locked) return "Paid jobs stay as they were."; if (!next.trim()) return "Description is required."; shop.updateJobLine(job.id, part.id, { description: next }); return null; }} />
      <EditableField label="Qty" kind="number" value={String(part.qty)} onSave={(next) => { if (locked) return "Paid jobs stay as they were."; shop.updateJobLine(job.id, part.id, { qty: Number(next) }); return null; }} />
      <EditableField label="Price" kind="number" value={String(part.unitPrice)} onSave={(next) => { if (locked) return "Paid jobs stay as they were."; shop.updateJobLine(job.id, part.id, { unitPrice: Number(next) }); return null; }} />
      <button type="button" className="self-end rounded-xl border border-zinc-700 px-3 py-2 text-sm" disabled={locked} onClick={() => shop.removeJobPart(job.id, part.id)}>Remove</button>
    </div>
  );
}

function AddLine({ jobId, locked }: { jobId: string; locked: boolean }) {
  const shop = useShop();
  const suggest = usePartSuggest(shop.state.vendors);
  const { draft } = suggest;
  if (locked) return null;
  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.description.trim()) return;
        shop.addManualJobPart(jobId, {
          partNumber: draft.partNumber,
          description: draft.description,
          qty: Number(draft.qty) || 1,
          unitPrice: Number(draft.price) || 0,
          unitCost: draft.cost.trim() === "" ? null : Number(draft.cost),
          vendorName: draft.vendorName,
          saveToBook: false,
          orderIt: false,
          today: shop.today,
        });
        suggest.reset();
      }}
    >
      <div className="grid gap-2 md:grid-cols-5">
        <input
          aria-label="Part #"
          value={draft.partNumber}
          onChange={(event) => suggest.setPartNumber(event.target.value)}
          onBlur={(event) => void suggest.lookupNow(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              void suggest.lookupNow((event.target as HTMLInputElement).value);
            }
          }}
          placeholder="Part #"
          className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm"
        />
        <input aria-label="Description" value={draft.description} onChange={(event) => suggest.setDescription(event.target.value)} placeholder="Description" className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm" />
        <input aria-label="Qty" value={draft.qty} onChange={(event) => suggest.setQty(event.target.value)} placeholder="Qty" className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm" />
        <input aria-label="Price" value={draft.price} onChange={(event) => suggest.setPrice(event.target.value)} placeholder="Price" className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium">Add line</button>
      </div>
      <div className="grid gap-2 md:grid-cols-2">
        <input aria-label="Cost" value={draft.cost} onChange={(event) => suggest.setCost(event.target.value)} placeholder="Cost" className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm" />
        <input aria-label="Vendor" value={draft.vendorName} onChange={(event) => suggest.setVendorName(event.target.value)} placeholder="Vendor" className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm" />
      </div>
      {draft.matches.length ? (
        <ul className="overflow-hidden rounded-xl border border-zinc-700">
          {draft.matches.map((hit) => (
            <li key={`${hit.partNumber}-${hit.description}`}>
              <button type="button" className="block w-full px-3 py-2 text-left text-sm hover:bg-zinc-800" onMouseDown={(event) => event.preventDefault()} onClick={() => void suggest.choose(hit)}>
                {hit.partNumber} · {hit.description}
                {hit.matchedOem?.length ? <span className="block text-xs text-zinc-400">OEM {hit.matchedOem.map((item) => `${item.brand} ${item.number}`).join(", ")}</span> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {draft.note ? <p className="text-sm text-emerald-300">{draft.note}</p> : null}
    </form>
  );
}

function timeline(job: Job): { id: string; date: string; label: string; href: string }[] {
  const href = `/pipeline/${job.id}`;
  const events = [{ id: `${job.id}-created`, date: job.createdOn, label: `Opened ${job.title}`, href }];
  if (job.scheduledDate) events.push({ id: `${job.id}-scheduled`, date: job.scheduledDate, label: `Scheduled ${job.title}`, href });
  if (job.invoiceDate) events.push({ id: `${job.id}-invoice`, date: job.invoiceDate, label: `Invoiced ${job.title}`, href });
  for (const payment of job.payments) events.push({ id: payment.id, date: payment.date, label: `Paid ${money(payment.amount)} · ${job.title}`, href });
  if (job.updatedOn) events.push({ id: `${job.id}-updated`, date: job.updatedOn, label: `Updated ${job.title}`, href });
  return events;
}
