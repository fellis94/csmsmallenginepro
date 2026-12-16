"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, Panel, PrimaryButton, inputClass } from "@/components/shop-ui";
import { money } from "@/lib/format";
import { equipmentLabel } from "@/lib/lookups";
import { priceQuote } from "@/lib/money";
import { findCustomerByPhone, phoneDigits } from "@/lib/phone";
import { cn } from "@/lib/utils";

const LEADS = ["Phone call", "Text", "Facebook"] as const;
const MACHINE_TYPES = ["Mower", "Trimmer", "Blower", "Chainsaw", "Other"] as const;

export default function NewJobPage() {
  const shop = useShop();
  const router = useRouter();
  const [lead, setLead] = useState<(typeof LEADS)[number]>("Phone call");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [equipmentId, setEquipmentId] = useState("");
  const [adding, setAdding] = useState(false);
  const [type, setType] = useState("Mower");
  const [customType, setCustomType] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [serial, setSerial] = useState("");
  const [problem, setProblem] = useState("");

  const match = useMemo(() => findCustomerByPhone(shop.state.customers, phone), [shop.state.customers, phone]);
  const machines = shop.state.equipment.filter((item) => item.customerId === match?.id);
  const quote = priceQuote({ laborHours: 0, parts: [] }, shop.state.settings);
  const readyCustomer = Boolean(match) || (phoneDigits(phone).length >= 10 && name.trim().length > 0);
  const readyMachine = Boolean(equipmentId) || (adding && make.trim() && model.trim());
  const canBuild = readyCustomer && readyMachine && problem.trim().length > 0;

  function build() {
    if (!canBuild) return;
    const jobId = nid("job");
    const customerId = match?.id ?? nid("cus");
    const newUnit = adding || !equipmentId
      ? {
          id: nid("eq"),
          customerId,
          type: (type === "Other" ? customType : type).trim() || "Equipment",
          year: null,
          make: make.trim(),
          model: model.trim(),
          serial: serial.trim(),
          sample: false,
        }
      : null;
    if (newUnit && (!newUnit.make || !newUnit.model)) return;
    shop.startQuotedJob({
      jobId,
      customerId: match ? match.id : null,
      customer: match
        ? null
        : {
            id: customerId,
            name: name.trim(),
            phone: phone.trim(),
            email: "",
            address: address.trim(),
            notes: "",
            sample: false,
          },
      equipmentIds: equipmentId && !adding ? [equipmentId] : [],
      equipment: newUnit && newUnit.make && newUnit.model ? newUnit : null,
      problem: problem.trim(),
      leadSource: lead,
      today: shop.today,
    });
    router.push(`/pipeline/${jobId}`);
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 lg:mx-0">
      <header>
        <p className="text-sm text-emerald-400">New job</p>
        <h1 className="text-3xl font-bold tracking-tight">Who called?</h1>
      </header>
      <div className="grid grid-cols-3 gap-2">
        {LEADS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setLead(item)}
            className={cn("rounded-2xl py-3 text-sm font-semibold", lead === item ? "bg-emerald-600" : "bg-zinc-900 text-zinc-300")}
          >
            {item === "Phone call" ? "Call" : item}
          </button>
        ))}
      </div>
      <Field label="Phone number">
        <input
          className={inputClass}
          inputMode="tel"
          autoComplete="tel"
          autoFocus
          placeholder="(816) 555-0100"
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setEquipmentId("");
          }}
        />
      </Field>
      {match ? (
        <Panel className="p-4">
          <p className="text-sm text-emerald-300">Existing customer</p>
          <p className="text-xl font-semibold">{match.name}</p>
          <p className="text-sm text-zinc-400">{match.address || "No address yet"}</p>
        </Panel>
      ) : phoneDigits(phone).length >= 10 ? (
        <Panel className="space-y-3 p-4">
          <p className="text-sm text-zinc-400">New customer</p>
          <Field label="Name">
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
          </Field>
          <Field label="Address">
            <input className={inputClass} value={address} onChange={(event) => setAddress(event.target.value)} placeholder="Where the truck goes" />
          </Field>
        </Panel>
      ) : null}

      {match || name.trim() ? (
        <Panel className="space-y-3 p-4">
          <p className="font-semibold">Machine</p>
          {machines.map((unit) => (
            <button
              key={unit.id}
              type="button"
              onClick={() => {
                setEquipmentId(unit.id);
                setAdding(false);
              }}
              className={cn(
                "block w-full rounded-2xl px-4 py-3 text-left",
                equipmentId === unit.id && !adding ? "bg-emerald-600" : "bg-zinc-950",
              )}
            >
              {equipmentLabel(unit)}
              <span className="block text-sm text-zinc-400">{unit.serial || unit.type}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setAdding(true);
              setEquipmentId("");
            }}
            className={cn("w-full rounded-2xl py-3 font-semibold", adding ? "bg-emerald-600" : "bg-zinc-950")}
          >
            Add a machine
          </button>
          {adding ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {MACHINE_TYPES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setType(item)}
                    className={cn("rounded-full px-3 py-2 text-sm", type === item ? "bg-emerald-700" : "bg-zinc-800")}
                  >
                    {item}
                  </button>
                ))}
              </div>
              {type === "Other" ? (
                <Field label="Type">
                  <input className={inputClass} value={customType} placeholder="Type" onChange={(event) => setCustomType(event.target.value)} />
                </Field>
              ) : null}
              <Field label="Make">
                <input className={inputClass} value={make} onChange={(event) => setMake(event.target.value)} />
              </Field>
              <Field label="Model">
                <input className={inputClass} value={model} onChange={(event) => setModel(event.target.value)} />
              </Field>
              <Field label="Serial">
                <input className={inputClass} value={serial} onChange={(event) => setSerial(event.target.value)} />
              </Field>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {readyMachine ? (
        <Field label="What's wrong?">
          <input className={inputClass} value={problem} placeholder="Won't start" onChange={(event) => setProblem(event.target.value)} />
        </Field>
      ) : null}

      <Panel className="p-4">
        <p className="text-sm text-zinc-400">Quote from your settings</p>
        <p className="text-3xl font-bold">{money(quote.total)}</p>
        <p className="text-sm text-zinc-500">
          {money(shop.state.settings.tripFee)} trip, {money(shop.state.settings.laborRate)}/hr, {money(shop.state.settings.minimumCharge)} minimum. Hours and parts come next.
        </p>
      </Panel>
      <PrimaryButton type="button" disabled={!canBuild} onClick={build}>
        Build quote
      </PrimaryButton>
    </div>
  );
}
