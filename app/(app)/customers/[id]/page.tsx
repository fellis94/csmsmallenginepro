"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, SamplePill, StagePill, inputClass } from "@/components/shop-ui";
import { formatDate } from "@/lib/format";
import { lastServiceDate } from "@/lib/lookups";

export default function CustomerDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const shop = useShop();
  const customer = shop.state.customers.find((item) => item.id === id);
  const [kind, setKind] = useState("");
  const [brand, setBrand] = useState("");
  const [model, setModel] = useState("");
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
    <div>
      <PageHeader title={customer.name} lede={customer.notes || customer.address} />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-zinc-300">
        {customer.sample ? <SamplePill /> : null}
        <span>{customer.phone || "No phone"}</span>
        <span>{customer.address}</span>
        <span>Last service {formatDate(lastServiceDate(shop.state, customer.id))}</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <h2 className="font-semibold">Equipment</h2>
          <ul className="mt-3 space-y-3 text-sm">
            {units.map((unit) => (
              <li key={unit.id} className="rounded-2xl border border-zinc-800 p-3">
                <p className="font-medium">{unit.kind}: {unit.brand} {unit.model}</p>
                <p className="text-zinc-500">Serial {unit.serial || "—"} · last service {formatDate(unit.lastServiceDate)}</p>
                <ul className="mt-2 space-y-1 text-zinc-400">
                  {jobs.filter((job) => job.equipmentId === unit.id).map((job) => (
                    <li key={job.id}>
                      <Link href={`/pipeline/${job.id}`} className="text-emerald-400">{job.title}</Link>
                      <span> · {formatDate(job.completedOn ?? job.createdOn)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <form
            className="mt-4 grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!brand.trim()) return;
              shop.addEquipment({
                id: nid("eq"),
                customerId: customer.id,
                kind: kind.trim() || "Equipment",
                brand: brand.trim(),
                model: model.trim(),
                serial: "",
                lastServiceDate: null,
                sample: false,
              });
              setKind("");
              setBrand("");
              setModel("");
            }}
          >
            <div className="grid gap-2 md:grid-cols-3">
              <Field label="Kind"><input className={inputClass} value={kind} onChange={(event) => setKind(event.target.value)} placeholder="Mower" /></Field>
              <Field label="Brand"><input className={inputClass} value={brand} onChange={(event) => setBrand(event.target.value)} required /></Field>
              <Field label="Model"><input className={inputClass} value={model} onChange={(event) => setModel(event.target.value)} /></Field>
            </div>
            <button type="submit" className="w-fit rounded-xl border border-zinc-700 px-3 py-2 text-sm">Add equipment</button>
          </form>
        </Panel>
        <Panel className="p-5">
          <h2 className="font-semibold">Jobs</h2>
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
  );
}
