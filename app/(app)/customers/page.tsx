"use client";

import Link from "next/link";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, SamplePill, inputClass } from "@/components/shop-ui";
import { formatDate } from "@/lib/format";
import { lastServiceDate, needsSeasonalReminder } from "@/lib/lookups";

export default function CustomersPage() {
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  return (
    <div>
      <PageHeader title="Customers" lede="Sample people only. Equipment and the last service date sit on each customer so a seasonal reminder is easy to see." />
      <button type="button" onClick={() => setOpen((value) => !value)} className="mb-4 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium">
        Add customer
      </button>
      {open ? (
        <Panel className="mb-4 p-5">
          <form
            className="grid gap-3 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) return;
              shop.addCustomer({
                id: nid("cus"),
                name: name.trim(),
                phone: phone.trim(),
                email: "",
                address: address.trim(),
                notes: "",
                sample: false,
              });
              setName("");
              setPhone("");
              setAddress("");
              setOpen(false);
            }}
          >
            <Field label="Name"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} required /></Field>
            <Field label="Phone"><input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
            <Field label="Service address"><input className={inputClass} value={address} onChange={(event) => setAddress(event.target.value)} /></Field>
            <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium md:col-span-3 md:w-fit">Save customer</button>
          </form>
        </Panel>
      ) : null}
      <Panel className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Equipment</th>
              <th className="px-4 py-3 font-medium">Last service</th>
            </tr>
          </thead>
          <tbody>
            {shop.state.customers.map((customer) => {
              const units = shop.state.equipment.filter((item) => item.customerId === customer.id);
              const last = lastServiceDate(shop.state, customer.id);
              const seasonal = needsSeasonalReminder(shop.state, customer.id, shop.today);
              return (
                <tr key={customer.id} className="border-b border-zinc-800/80">
                  <td className="px-4 py-3">
                    <Link href={`/customers/${customer.id}`} className="text-emerald-400 hover:text-emerald-300">{customer.name}</Link>
                    {customer.sample ? <span className="ml-2"><SamplePill /></span> : null}
                  </td>
                  <td className="px-4 py-3 text-zinc-300">{customer.phone || "—"}</td>
                  <td className="px-4 py-3 text-zinc-300">{units.length}</td>
                  <td className="px-4 py-3">
                    {formatDate(last)}
                    {seasonal ? <span className="ml-2 text-xs text-amber-300">Seasonal reminder</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
