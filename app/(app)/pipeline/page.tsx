"use client";

import Link from "next/link";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { EquipmentPicker, equipmentFromDraft, type UnitDraft } from "@/components/equipment-picker";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, SamplePill, StagePill, inputClass } from "@/components/shop-ui";
import { formatDate, money } from "@/lib/format";
import { customerName, equipmentById, equipmentLabel } from "@/lib/lookups";
import { LEAD_SOURCES, STAGES, STAGE_LABEL, type Stage } from "@/lib/types";

export default function PipelinePage() {
  const shop = useShop();
  const { state } = shop;
  const [stage, setStage] = useState<Stage | "all">("all");
  const [source, setSource] = useState("all");
  const [reply, setReply] = useState("all");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [problem, setProblem] = useState("");
  const [leadSource, setLeadSource] = useState<string>(LEAD_SOURCES[1]);
  const [existingId, setExistingId] = useState("");
  const [newCustomerId, setNewCustomerId] = useState("");
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [unitDraft, setUnitDraft] = useState<UnitDraft | null>(null);

  const counts = STAGES.map((item) => ({ stage: item, count: state.jobs.filter((job) => job.stage === item).length }));
  const jobs = state.jobs.filter((job) => {
    if (stage !== "all" && job.stage !== stage) return false;
    if (source !== "all" && job.leadSource !== source) return false;
    if (reply === "shop" && job.nextReplyBy !== "shop") return false;
    if (reply === "customer" && job.nextReplyBy !== "customer") return false;
    return true;
  });

  function logLead(event: React.FormEvent) {
    event.preventDefault();
    const jobId = nid("job");
    const customerId = existingId || newCustomerId;
    const customer = existingId
      ? null
      : {
          id: customerId,
          name: name.trim(),
          phone: phone.trim(),
          email: "",
          address: address.trim(),
          notes: "",
          sample: false,
        };
    if (!customerId || (!existingId && !customer?.name)) return;
    const unit = equipmentFromDraft(customerId, unitDraft, nid("eq"));
    if (unitDraft && !unit) return;
    shop.logLead({
      jobId,
      customerId: existingId || null,
      customer,
      equipmentIds: selectedUnits,
      equipment: unit,
      problem,
      leadSource,
      today: shop.today,
    });
    setOpen(false);
    setName("");
    setPhone("");
    setAddress("");
    setSelectedUnits([]);
    setUnitDraft(null);
    setProblem("");
  }

  return (
    <div>
      <PageHeader title="Pipeline" lede="Every lead and job, from New through Paid. The reply column is who has to answer next, and how long they have had it." />
      <div className="mb-4 flex flex-wrap gap-2">
        <FilterChip active={stage === "all"} onClick={() => setStage("all")} label={`All ${state.jobs.length}`} />
        {counts.map((item) => (
          <FilterChip key={item.stage} active={stage === item.stage} onClick={() => setStage(item.stage)} label={`${STAGE_LABEL[item.stage]} ${item.count}`} />
        ))}
      </div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Lead source">
          <select className={inputClass} value={source} onChange={(event) => setSource(event.target.value)}>
            <option value="all">All sources</option>
            {LEAD_SOURCES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Who owes the reply">
          <select className={inputClass} value={reply} onChange={(event) => setReply(event.target.value)}>
            <option value="all">Anyone</option>
            <option value="shop">Shop</option>
            <option value="customer">Customer</option>
          </select>
        </Field>
        <button type="button" onClick={() => { setOpen((value) => !value); if (!newCustomerId) setNewCustomerId(nid("cus")); }} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium hover:bg-emerald-700">
          Log a lead
        </button>
      </div>
      {open ? (
        <Panel className="mb-4 p-5">
          <form onSubmit={logLead} className="grid gap-3 md:grid-cols-2">
            <Field label="Existing sample customer">
              <select className={inputClass} value={existingId} onChange={(event) => { setExistingId(event.target.value); setSelectedUnits([]); setUnitDraft(null); }}>
                <option value="">New customer</option>
                {state.customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>{customer.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Name">
              <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} disabled={Boolean(existingId)} required={!existingId} />
            </Field>
            <Field label="Phone">
              <input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} disabled={Boolean(existingId)} />
            </Field>
            <Field label="Service address">
              <input className={inputClass} value={address} onChange={(event) => setAddress(event.target.value)} disabled={Boolean(existingId)} placeholder="Where the truck goes" />
            </Field>
            <Field label="Lead source">
              <select className={inputClass} value={leadSource} onChange={(event) => setLeadSource(event.target.value)}>
                {LEAD_SOURCES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <EquipmentPicker
              customerId={existingId || newCustomerId}
              selected={selectedUnits}
              onChange={setSelectedUnits}
              draft={unitDraft}
              onDraft={setUnitDraft}
            />
            <div className="md:col-span-2">
              <Field label="Problem">
                <input className={inputClass} value={problem} onChange={(event) => setProblem(event.target.value)} required placeholder="What is wrong" />
              </Field>
            </div>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium md:col-span-2 md:w-fit">
              Save lead
            </button>
          </form>
        </Panel>
      ) : null}
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Equipment</th>
              <th className="px-4 py-3 font-medium">Problem</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium">Owes reply</th>
              <th className="px-4 py-3 text-right font-medium">Quote</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id} className="border-b border-zinc-800/80">
                <td className="px-4 py-3">
                  <Link href={`/pipeline/${job.id}`} className="font-medium text-emerald-400 hover:text-emerald-300">
                    {customerName(state, job.customerId)}
                  </Link>
                  {job.sample ? <span className="ml-2"><SamplePill /></span> : null}
                </td>
                <td className="px-4 py-3 text-zinc-300">{job.equipmentIds.map((id) => equipmentLabel(equipmentById(state, id))).join(", ") || "—"}</td>
                <td className="px-4 py-3 text-zinc-300">{job.title}</td>
                <td className="px-4 py-3"><StagePill stage={job.stage} /></td>
                <td className="px-4 py-3 text-zinc-400">{job.leadSource}</td>
                <td className="px-4 py-3 text-zinc-300">
                  {job.nextReplyBy === "none" ? "—" : `${job.nextReplyBy === "shop" ? "Shop" : "Customer"} since ${formatDate(job.nextReplySince)}`}
                </td>
                <td className="px-4 py-3 text-right">{job.quotedAmount == null ? "—" : money(job.quotedAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`rounded-full px-3 py-1 text-sm ${active ? "bg-emerald-600 text-white" : "bg-zinc-900 text-zinc-300"}`}>
      {label}
    </button>
  );
}
