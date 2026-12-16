"use client";

import { useEffect, useState } from "react";
import { nid } from "@/lib/actions";
import { EquipmentPicker, equipmentFromDraft, type UnitDraft } from "@/components/equipment-picker";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, SamplePill, inputClass } from "@/components/shop-ui";
import { money } from "@/lib/format";
import { customerName, openJobs, vendorName } from "@/lib/lookups";
import { searchCatalog, type PartHit } from "@/lib/vendors";
import { LEAD_SOURCES } from "@/lib/types";

export default function SearchPage() {
  const shop = useShop();
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<PartHit[]>([]);
  const [jobId, setJobId] = useState("");
  const [qty, setQty] = useState(1);
  const [notice, setNotice] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [problem, setProblem] = useState("");
  const [leadSource, setLeadSource] = useState<string>("Phone call");
  const [existingId, setExistingId] = useState("");
  const [newCustomerId] = useState(() => nid("cus"));
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [unitDraft, setUnitDraft] = useState<UnitDraft | null>(null);

  useEffect(() => {
    let cancelled = false;
    void searchCatalog(shop.state.parts, query).then((results) => {
      if (!cancelled) setHits(results);
    });
    return () => {
      cancelled = true;
    };
  }, [query, shop.state.parts]);

  function addToQuote(hit: PartHit) {
    if (!jobId) {
      setNotice("Choose a quote above, or start a new one, then add the part.");
      setShowNew(true);
      return;
    }
    shop.addPartToJob(jobId, hit.partId, qty);
    setNotice(`Added ${hit.partNumber} to the quote. On-hand dropped by ${qty}.`);
  }

  function addToOrder(hit: PartHit) {
    shop.addPartToVendorDraft(hit.partId, qty, jobId || null);
    setNotice(`Added ${hit.partNumber} to the ${vendorName(shop.state, hit.vendorId)} draft purchase order.`);
  }

  function startQuote(event: React.FormEvent) {
    event.preventDefault();
    const newJobId = nid("job");
    const customerId = existingId || newCustomerId;
    const customer = existingId
      ? null
      : { id: customerId, name: name.trim(), phone: phone.trim(), email: "", address: address.trim(), notes: "", sample: false };
    if (!customerId || (!existingId && !customer?.name)) return;
    const unit = equipmentFromDraft(customerId, unitDraft, nid("eq"));
    if (unitDraft && !unit) {
      setNotice("New equipment needs a make, model, and serial number.");
      return;
    }
    shop.startQuote({
      jobId: newJobId,
      customerId: existingId || null,
      customer,
      equipmentIds: selectedUnits,
      equipment: unit,
      problem: problem || "New quote",
      leadSource,
      today: shop.today,
      partId: null,
      qty: 1,
    });
    setJobId(newJobId);
    setShowNew(false);
    setNotice("Quote started at 1 hour. Add parts with Add to Quote.");
  }

  return (
    <div>
      <PageHeader
        title="Parts search"
        lede="Rotary comes first, then the rest of the vendor price book. These rows are sample prices. The Rotary adapter is the plug for a real dealer API later. Other vendors use the manual price file."
      />
      <form
        className="mb-4 flex flex-col gap-3 md:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Part number, blade, belt, filter..."
          className="flex-1 rounded-2xl border border-zinc-700 bg-zinc-900 px-5 py-4 text-base outline-none focus:border-emerald-500"
        />
        <button type="submit" className="rounded-2xl bg-emerald-600 px-8 py-4 font-semibold hover:bg-emerald-700">
          Search
        </button>
      </form>
      <Panel className="mb-4 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Add parts to this quote">
            <select className={inputClass} value={jobId} onChange={(event) => setJobId(event.target.value)}>
              <option value="">Choose a quote</option>
              {openJobs(shop.state).map((job) => (
                <option key={job.id} value={job.id}>
                  {customerName(shop.state, job.customerId)} · {job.title}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Qty">
            <input className={`${inputClass} w-20`} type="number" min="1" value={qty} onChange={(event) => setQty(Math.max(1, Number(event.target.value) || 1))} />
          </Field>
          <button type="button" onClick={() => setShowNew((value) => !value)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm">
            New quote
          </button>
        </div>
        {notice ? <p className="mt-3 text-sm text-emerald-300">{notice}</p> : null}
        {showNew ? (
          <form onSubmit={startQuote} className="mt-4 grid gap-3 md:grid-cols-2">
            <Field label="Customer">
              <select className={inputClass} value={existingId} onChange={(event) => { setExistingId(event.target.value); setSelectedUnits([]); setUnitDraft(null); }}>
                <option value="">New customer</option>
                {shop.state.customers.map((customer) => (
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
              <input className={inputClass} value={address} onChange={(event) => setAddress(event.target.value)} disabled={Boolean(existingId)} />
            </Field>
            <Field label="Lead source">
              <select className={inputClass} value={leadSource} onChange={(event) => setLeadSource(event.target.value)}>
                {LEAD_SOURCES.map((source) => (
                  <option key={source}>{source}</option>
                ))}
              </select>
            </Field>
            <Field label="Problem">
              <input className={inputClass} value={problem} onChange={(event) => setProblem(event.target.value)} placeholder="What the quote is for" />
            </Field>
            <EquipmentPicker
              customerId={existingId || newCustomerId}
              selected={selectedUnits}
              onChange={setSelectedUnits}
              draft={unitDraft}
              onDraft={setUnitDraft}
            />
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium md:col-span-2 md:w-fit">
              Start quote
            </button>
          </form>
        ) : null}
      </Panel>
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Part #</th>
              <th className="px-4 py-3 font-medium">Description</th>
              <th className="px-4 py-3 font-medium">Vendor</th>
              <th className="px-4 py-3 text-right font-medium">List</th>
              <th className="px-4 py-3 text-right font-medium">Cost</th>
              <th className="px-4 py-3 text-center font-medium">On hand</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {hits.map((hit) => (
              <tr key={hit.partId} className="border-b border-zinc-800/80">
                <td className="px-4 py-3 font-mono text-xs">{hit.partNumber}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {hit.description}
                    {hit.sample ? <SamplePill /> : null}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>{vendorName(shop.state, hit.vendorId)}</div>
                  <div className="text-xs text-zinc-500">{hit.adapterLabel}</div>
                </td>
                <td className="px-4 py-3 text-right font-medium">{money(hit.listPrice)}</td>
                <td className="px-4 py-3 text-right text-zinc-400">{money(hit.dealerCost)}</td>
                <td className="px-4 py-3 text-center">
                  <span className={hit.onHand <= hit.reorderPoint ? "text-amber-300" : "text-emerald-300"}>{hit.onHand}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={() => addToQuote(hit)} className="text-sm font-medium text-emerald-400 hover:text-emerald-300">
                      Add to Quote
                    </button>
                    <button type="button" onClick={() => addToOrder(hit)} className="text-sm text-zinc-300 hover:text-white">
                      Add to order
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {hits.length === 0 ? <p className="px-4 py-8 text-center text-zinc-500">No sample parts match that search.</p> : null}
      </Panel>
    </div>
  );
}
