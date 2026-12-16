"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { equipmentFromDraft, emptyUnitDraft, type UnitDraft } from "@/components/equipment-picker";
import { useShop } from "@/components/shop-provider";
import { CustomerWorkspace } from "@/components/customer-workspace";
import { ServiceHistory } from "@/components/service-history";
import { Field, PageHeader, Panel, SamplePill, StagePill, inputClass } from "@/components/shop-ui";
import { formatDate } from "@/lib/format";
import { equipmentLabel, jobsForUnit, lastServiceDate, lastServiceForUnit } from "@/lib/lookups";

export default function CustomerDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const shop = useShop();
  const customer = shop.state.customers.find((item) => item.id === id);
  const [draft, setDraft] = useState<UnitDraft>(emptyUnitDraft());
  const [warning, setWarning] = useState("");
  if (!customer) {
    return (
      <div>
        <PageHeader title="Customer not found" />
        <Link href="/customers" className="text-emerald-400">Back to customers</Link>
      </div>
    );
  }
  const units = shop.state.equipment.filter((item) => item.customerId === customer.id);
  const jobs = shop.state.jobs.filter((job) => job.customerId === customer.id);

  return (
    <>
    <div className="hidden lg:block">
      <CustomerWorkspace customer={customer} />
    </div>
    <div className="lg:hidden">
      <PageHeader title={customer.name} lede="Invoices and quotes are billed to this customer. Each machine below has its own service history." />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-zinc-300">
        {customer.sample ? <SamplePill /> : null}
        <span>{customer.phone || "No phone"}</span>
        <span>{customer.address}</span>
        <span>Last service {formatDate(lastServiceDate(shop.state, customer.id))}</span>
      </div>
      <div className="space-y-4">
        {units.map((unit) => (
          <Panel key={unit.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Link href={`/equipment/${unit.id}`} className="text-lg font-semibold text-emerald-400 hover:text-emerald-300">
                  {equipmentLabel(unit)}
                </Link>
                <p className="mt-1 text-sm text-zinc-400">{unit.type} · serial {unit.serial}</p>
                <p className="text-sm text-zinc-400">Last service {formatDate(lastServiceForUnit(shop.state, unit.id))}</p>
              </div>
              {unit.sample ? <SamplePill /> : null}
            </div>
            <div className="mt-4">
              <ServiceHistory jobs={jobsForUnit(shop.state, unit.id)} />
            </div>
          </Panel>
        ))}
        <Panel className="p-5">
          <h2 className="font-semibold">Add equipment</h2>
          <form
            className="mt-3 grid gap-2 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              const unit = equipmentFromDraft(customer.id, draft, nid("eq"));
              if (!unit) {
                setWarning("Make, model, and serial number are required.");
                return;
              }
              shop.addEquipment(unit);
              setDraft(emptyUnitDraft());
              setWarning("");
            }}
          >
            <Field label="Type"><input className={inputClass} value={draft.type} onChange={(event) => setDraft({ ...draft, type: event.target.value })} placeholder="Mower" /></Field>
            <Field label="Year"><input className={inputClass} value={draft.year} onChange={(event) => setDraft({ ...draft, year: event.target.value })} placeholder="2021" /></Field>
            <Field label="Make"><input className={inputClass} value={draft.make} onChange={(event) => setDraft({ ...draft, make: event.target.value })} required /></Field>
            <Field label="Model"><input className={inputClass} value={draft.model} onChange={(event) => setDraft({ ...draft, model: event.target.value })} required /></Field>
            <Field label="Serial number"><input className={inputClass} value={draft.serial} onChange={(event) => setDraft({ ...draft, serial: event.target.value })} required /></Field>
            <button type="submit" className="rounded-xl bg-emerald-600 px-3 py-2 text-sm md:col-span-3 md:w-fit">Save equipment</button>
          </form>
          {warning ? <p className="mt-2 text-sm text-amber-300">{warning}</p> : null}
        </Panel>
        <Panel className="p-5">
          <h2 className="font-semibold">All jobs billed to {customer.name}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {jobs.map((job) => (
              <li key={job.id} className="flex items-center justify-between gap-2">
                <Link href={`/pipeline/${job.id}`} className="text-emerald-400">{job.title}</Link>
                <StagePill stage={job.stage} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
    </>
  );
}
