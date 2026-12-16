"use client";

import Link from "next/link";
import { useState } from "react";
import { PartsLookupLinks } from "@/components/parts-lookup-links";
import { fillFromPriceBook } from "@/components/price-lookup";
import { QuoteBreakdown } from "@/components/quote-breakdown";
import { useShop } from "@/components/shop-provider";
import { Field, Panel, PrimaryButton, SecondaryButton, StagePill, inputClass } from "@/components/shop-ui";
import { formatDate, money } from "@/lib/format";
import { customerById, equipmentById, equipmentLabel } from "@/lib/lookups";
import { jobBalance, priceQuote } from "@/lib/money";
import { FLOW_STAGES, METHOD_LABEL, PAYMENT_METHODS, STAGE_LABEL, type Job, type PaymentMethod, type Stage } from "@/lib/types";
import { cn } from "@/lib/utils";

export function JobCard({ job }: { job: Job }) {
  const shop = useShop();
  const customer = customerById(shop.state, job.customerId);
  const units = job.equipmentIds.map((id) => equipmentById(shop.state, id)).filter((item) => item != null);
  const quote = priceQuote(job, shop.state.settings);
  const balance = jobBalance(job);

  return (
    <div className="mx-auto max-w-lg">
      <Stepper stage={job.stage} />
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <StagePill stage={job.stage} />
          <span className="text-sm text-zinc-500">{job.leadSource}</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">{job.title || "New job"}</h1>
        <p className="mt-1 text-lg text-zinc-200">{customer?.name}</p>
        {customer?.phone ? (
          <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="text-base text-emerald-400">
            {customer.phone}
          </a>
        ) : null}
        <p className="text-sm text-zinc-400">{job.serviceAddress || customer?.address}</p>
        <div className="mt-2 space-y-1">
          {units.map((unit) => (
            <Link key={unit.id} href={`/equipment/${unit.id}`} className="block text-sm text-zinc-300">
              {equipmentLabel(unit)}
              {unit.serial ? ` · ${unit.serial}` : ""}
            </Link>
          ))}
        </div>
      </div>

      {job.stage === "new" ? (
        <Panel className="space-y-3 p-4">
          <Field label="What's wrong?">
            <input className={inputClass} value={job.title} onChange={(event) => shop.updateJob(job.id, { title: event.target.value })} />
          </Field>
          <PrimaryButton type="button" onClick={() => shop.buildQuote(job.id)}>Build quote</PrimaryButton>
        </Panel>
      ) : null}

      {job.stage === "quoted" ? <Quoted job={job} total={quote.total} /> : null}
      {job.stage === "scheduled" ? <Scheduled job={job} total={quote.total} /> : null}
      {job.stage === "working" ? <Working job={job} total={quote.total} /> : null}
      {job.stage === "done" ? <Done job={job} balance={balance} /> : null}
      {job.stage === "paid" ? <Paid job={job} /> : null}
      {job.stage === "lost" ? (
        <Panel className="space-y-3 p-4">
          <p className="text-lg">Marked lost. Lead source stays {job.leadSource}.</p>
          <Link href="/today" className="block text-center text-emerald-400">Back to today</Link>
        </Panel>
      ) : null}
    </div>
  );
}

function Stepper({ stage }: { stage: Stage }) {
  if (stage === "lost") return <p className="mb-3 text-sm text-zinc-400">Lost</p>;
  return (
    <ol className="mb-4 flex gap-1 overflow-x-auto">
      {FLOW_STAGES.map((item) => (
        <li
          key={item}
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
            item === stage ? "bg-emerald-600 text-white" : "bg-zinc-900 text-zinc-500",
          )}
        >
          {STAGE_LABEL[item]}
        </li>
      ))}
    </ol>
  );
}

function QuoteTotal({ total }: { total: number }) {
  const shop = useShop();
  const { settings } = shop.state;
  return (
    <div>
      <p className="text-sm text-zinc-400">
        {money(settings.tripFee)} trip + labor at {money(settings.laborRate)}/hr, {money(settings.minimumCharge)} minimum
      </p>
      <p className="mt-1 text-4xl font-bold">{money(total)}</p>
    </div>
  );
}

function Quoted({ job, total }: { job: Job; total: number }) {
  const shop = useShop();
  const [date, setDate] = useState(job.scheduledDate ?? "");
  const [time, setTime] = useState(job.scheduledTime ?? "");
  return (
    <div className="space-y-3">
      <Panel className="space-y-3 p-4">
        <QuoteTotal total={total} />
        <QuoteBreakdown job={job} settings={shop.state.settings} />
      </Panel>
      <Panel className="space-y-3 p-4">
        <p className="text-lg font-semibold">Customer said yes?</p>
        <Field label="Date">
          <input className={inputClass} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
        <Field label="Time">
          <input className={inputClass} type="time" value={time} onChange={(event) => setTime(event.target.value)} />
        </Field>
        <PrimaryButton type="button" disabled={!date} onClick={() => shop.scheduleJob(job.id, date, time)}>
          Yes — schedule
        </PrimaryButton>
        <SecondaryButton type="button" onClick={() => shop.markLost(job.id)}>
          No — mark lost
        </SecondaryButton>
      </Panel>
    </div>
  );
}

function Scheduled({ job, total }: { job: Job; total: number }) {
  const shop = useShop();
  return (
    <div className="space-y-3">
      <Panel className="space-y-2 p-4">
        <p className="text-sm text-zinc-400">Scheduled</p>
        <p className="text-2xl font-semibold">
          {formatDate(job.scheduledDate)}
          {job.scheduledTime ? ` · ${job.scheduledTime}` : ""}
        </p>
        <p className="text-lg text-zinc-300">{money(total)}</p>
      </Panel>
      <PrimaryButton type="button" onClick={() => shop.startJob(job.id)}>Start the job</PrimaryButton>
    </div>
  );
}

function Working({ job, total }: { job: Job; total: number }) {
  const shop = useShop();
  const units = job.equipmentIds.map((id) => equipmentById(shop.state, id)).filter((item) => item != null);
  return (
    <div className="space-y-3">
      <Panel className="p-4">
        <QuoteTotal total={total} />
      </Panel>
      <Panel className="space-y-3 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-zinc-400">Labor hours</p>
            <p className="text-3xl font-semibold">{job.laborHours}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="h-14 w-14 rounded-2xl bg-zinc-800 text-3xl" onClick={() => shop.updateJob(job.id, { laborHours: Math.max(0, roundHalf(job.laborHours - 0.5)) })}>−</button>
            <button type="button" className="h-14 w-14 rounded-2xl bg-zinc-800 text-3xl" onClick={() => shop.updateJob(job.id, { laborHours: roundHalf(job.laborHours + 0.5) })}>+</button>
          </div>
        </div>
      </Panel>
      <Panel className="space-y-3 p-4">
        <h2 className="text-lg font-semibold">Parts</h2>
        <ul className="space-y-2 text-sm">
          {job.parts.length === 0 ? <li className="text-zinc-500">No parts yet.</li> : null}
          {job.parts.map((part) => (
            <li key={part.id} className="flex items-center justify-between gap-3">
              <span>{part.qty} × {part.description}</span>
              <span className="flex items-center gap-3">
                <span>{money(part.qty * part.unitPrice)}</span>
                <button type="button" className="text-zinc-400" onClick={() => shop.removeJobPart(job.id, part.id)}>Remove</button>
              </span>
            </li>
          ))}
        </ul>
        <ShelfParts jobId={job.id} />
        <ManualPart jobId={job.id} />
        {units.map((unit) => (
          <PartsLookupLinks key={unit.id} unit={unit} />
        ))}
      </Panel>
      <PrimaryButton type="button" onClick={() => shop.convertToInvoice(job.id)}>Mark done</PrimaryButton>
    </div>
  );
}

function ShelfParts({ jobId }: { jobId: string }) {
  const shop = useShop();
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const matches = shop.state.parts
    .filter((part) => !needle || part.partNumber.toLowerCase().includes(needle) || part.description.toLowerCase().includes(needle))
    .slice(0, 6);
  if (shop.state.parts.length === 0) return null;
  return (
    <div className="space-y-2">
      <Field label="From inventory">
        <input className={inputClass} value={query} placeholder="Part number or name" onChange={(event) => setQuery(event.target.value)} />
      </Field>
      {matches.map((part) => (
        <button
          key={part.id}
          type="button"
          className="block w-full rounded-2xl bg-zinc-950 px-4 py-3 text-left text-sm active:bg-zinc-800"
          onClick={() => shop.addPartToJob(jobId, part.id, 1)}
        >
          {part.partNumber} · {part.description}
          <span className="block text-zinc-500">{part.onHand} on hand · {money(part.listPrice)}</span>
        </button>
      ))}
    </div>
  );
}

function ManualPart({ jobId }: { jobId: string }) {
  const shop = useShop();
  const [partNumber, setPartNumber] = useState("");
  const [description, setDescription] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [priceTouched, setPriceTouched] = useState(false);
  const [cost, setCost] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [saveToBook, setSaveToBook] = useState(true);
  const [orderIt, setOrderIt] = useState(false);
  const [matchNote, setMatchNote] = useState("");
  const [refGroups, setRefGroups] = useState<{ brand: string; numbers: string[] }[]>([]);

  return (
    <form
      className="space-y-3 rounded-2xl border border-zinc-800 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!description.trim()) return;
        shop.addManualJobPart(jobId, {
          partNumber,
          description,
          qty: Number(qty) || 1,
          unitPrice: Number(price) || 0,
          unitCost: cost.trim() === "" ? null : Number(cost),
          vendorName,
          saveToBook,
          orderIt,
          today: shop.today,
        });
        setPartNumber("");
        setDescription("");
        setQty("1");
        setPrice("");
        setPriceTouched(false);
        setCost("");
        setOrderIt(false);
        setMatchNote("");
        setRefGroups([]);
      }}
    >
      <p className="font-semibold">Add part manually</p>
      <Field label="Part number">
        <input
          className={inputClass}
          value={partNumber}
          onChange={(event) => setPartNumber(event.target.value)}
          onBlur={() => {
            void (async () => {
              const hit = await fillFromPriceBook(partNumber, shop.state.vendors, {
                setDescription: (value) => setDescription((current) => current || value),
                setPrice: (value) => {
                  if (!priceTouched) setPrice(value);
                },
                setCost: (value) => setCost((current) => current || value),
                setVendorName: (value) => setVendorName((current) => current || value),
              });
              if (!hit) {
                setMatchNote("");
                setRefGroups([]);
                return;
              }
              if (hit.partNumber !== partNumber.trim()) setPartNumber(hit.partNumber);
              const matched = (hit.matchedOem ?? []).map((item) => `${item.brand} ${item.number}`.trim()).filter(Boolean);
              setMatchNote(hit.oemFromDescription ? "OEM # from description, may be incomplete." : matched.length ? `Matched OEM ${matched.join(", ")}` : "Price from the price book.");
              const detail = await fetch(`/api/shop/price-book?detail=${encodeURIComponent(hit.partNumber)}`);
              const body = (await detail.json().catch(() => null)) as { crossRefs?: { brand: string; numbers: string[] }[] } | null;
              setRefGroups(body?.crossRefs ?? []);
            })();
          }}
        />
      </Field>
      {matchNote ? <p className="text-sm text-emerald-300">{matchNote}</p> : null}
      {refGroups.length ? (
        <div className="max-h-40 space-y-1 overflow-y-auto text-xs text-zinc-400">
          {refGroups.map((group) => (
            <p key={group.brand}><span className="text-zinc-200">{group.brand}</span> {group.numbers.join(", ")}</p>
          ))}
        </div>
      ) : null}
      <Field label="Description">
        <input className={inputClass} value={description} onChange={(event) => setDescription(event.target.value)} required />
      </Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Qty">
          <input className={inputClass} inputMode="decimal" value={qty} onChange={(event) => setQty(event.target.value)} />
        </Field>
        <Field label="Your price">
          <input className={inputClass} inputMode="decimal" value={price} onChange={(event) => { setPriceTouched(true); setPrice(event.target.value); }} placeholder="0" />
        </Field>
        <Field label="Cost">
          <input className={inputClass} inputMode="decimal" value={cost} onChange={(event) => setCost(event.target.value)} placeholder="Optional" />
        </Field>
      </div>
      <Field label="Vendor">
        <input className={inputClass} value={vendorName} list="job-vendors" placeholder="Optional" onChange={(event) => setVendorName(event.target.value)} />
        <datalist id="job-vendors">
          {shop.state.vendors.map((vendor) => (
            <option key={vendor.id} value={vendor.name} />
          ))}
        </datalist>
      </Field>
      <label className="flex items-center gap-3 py-1 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={saveToBook} onChange={(event) => setSaveToBook(event.target.checked)} />
        Save to inventory
      </label>
      <label className="flex items-center gap-3 py-1 text-sm">
        <input type="checkbox" className="h-5 w-5" checked={orderIt} onChange={(event) => setOrderIt(event.target.checked)} />
        Need to order
      </label>
      <SecondaryButton type="submit">Add this part</SecondaryButton>
    </form>
  );
}

function Done({ job, balance }: { job: Job; balance: number }) {
  const shop = useShop();
  return (
    <div className="space-y-3">
      <Panel className="p-4">
        <p className="text-sm text-zinc-400">Invoice</p>
        <p className="text-4xl font-bold">{money(job.invoiceAmount ?? 0)}</p>
        <p className="mt-1 text-sm text-zinc-400">Balance {money(balance)}</p>
      </Panel>
      {balance > 0 ? (
        <>
          <p className="text-lg font-semibold">Paid on the spot?</p>
          <div className="grid grid-cols-2 gap-2">
            {PAYMENT_METHODS.map((method) => (
              <button
                key={method}
                type="button"
                onClick={() => shop.markPaid(job.id, method as PaymentMethod)}
                className="rounded-2xl bg-emerald-600 py-4 text-lg font-semibold active:bg-emerald-700"
              >
                {METHOD_LABEL[method]}
              </button>
            ))}
          </div>
          <Link href="/invoices" className="block py-3 text-center text-base text-zinc-400">
            Not yet — leave it on money owed
          </Link>
        </>
      ) : (
        <p className="text-emerald-300">Paid in full.</p>
      )}
    </div>
  );
}

function Paid({ job }: { job: Job }) {
  const shop = useShop();
  const unit = equipmentById(shop.state, job.equipmentIds[0] ?? null);
  const payment = job.payments.at(-1);
  return (
    <Panel className="space-y-3 p-4">
      <p className="text-sm text-emerald-300">Paid</p>
      <p className="text-4xl font-bold">{money(job.invoiceAmount ?? 0)}</p>
      {payment ? <p className="text-lg">{METHOD_LABEL[payment.method]} · {formatDate(payment.date)}</p> : null}
      <p className="text-sm text-zinc-400">This payment is on the machine history and in this week&apos;s collected total.</p>
      {unit ? (
        <Link href={`/equipment/${unit.id}`} className="block text-emerald-400">
          {equipmentLabel(unit)} history
        </Link>
      ) : null}
      <Link href="/today" className="block text-emerald-400">Back to today</Link>
    </Panel>
  );
}

function roundHalf(value: number): number {
  return Math.round(value * 2) / 2;
}
