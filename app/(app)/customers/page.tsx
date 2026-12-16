"use client";

import Link from "next/link";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, SamplePill, inputClass } from "@/components/shop-ui";
import { formatDate, money } from "@/lib/format";
import { lastServiceDate, needsSeasonalReminder } from "@/lib/lookups";
import { jobBalance } from "@/lib/money";

export default function CustomersPage() {
  const shop = useShop();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"name" | "spent" | "owed" | "last">("name");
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
      <CustomersDesktop query={query} setQuery={setQuery} sort={sort} setSort={setSort} />
      <Panel className="overflow-x-auto lg:hidden">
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

function CustomersDesktop({
  query,
  setQuery,
  sort,
  setSort,
}: {
  query: string;
  setQuery: (value: string) => void;
  sort: "name" | "spent" | "owed" | "last";
  setSort: (value: "name" | "spent" | "owed" | "last") => void;
}) {
  const shop = useShop();
  const needle = query.trim().toLowerCase();
  const rows = shop.state.customers
    .map((customer) => {
      const machines = shop.state.equipment.filter((item) => item.customerId === customer.id).length;
      const jobs = shop.state.jobs.filter((job) => job.customerId === customer.id);
      const spent = jobs.reduce((sum, job) => sum + job.payments.reduce((paid, payment) => paid + payment.amount, 0), 0);
      const owed = jobs.reduce((sum, job) => sum + jobBalance(job), 0);
      const last = lastServiceDate(shop.state, customer.id);
      return { customer, machines, spent, owed, last };
    })
    .filter((row) => !needle || row.customer.name.toLowerCase().includes(needle) || row.customer.phone.toLowerCase().includes(needle))
    .sort((a, b) => {
      if (sort === "spent") return b.spent - a.spent;
      if (sort === "owed") return b.owed - a.owed;
      if (sort === "last") return (b.last ?? "").localeCompare(a.last ?? "");
      return a.customer.name.localeCompare(b.customer.name);
    });
  return (
    <div className="hidden lg:block">
      <div className="mb-3 flex gap-2">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customers" className="w-full max-w-sm rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm" />
        <select value={sort} onChange={(event) => setSort(event.target.value as "name" | "spent" | "owed" | "last")} className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm">
          <option value="name">Sort by name</option>
          <option value="spent">Sort by spent</option>
          <option value="owed">Sort by owed</option>
          <option value="last">Sort by last service</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-zinc-800">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-3">Name</th>
              <th className="px-3 py-3">Phone</th>
              <th className="px-3 py-3">Machines</th>
              <th className="px-3 py-3">Last service</th>
              <th className="px-3 py-3">Total spent</th>
              <th className="px-3 py-3">Balance owed</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.customer.id} className="border-t border-zinc-800">
                <td className="px-3 py-3"><Link href={`/customers/${row.customer.id}`} className="text-emerald-400">{row.customer.name}</Link></td>
                <td className="px-3 py-3">{row.customer.phone || "—"}</td>
                <td className="px-3 py-3">{row.machines}</td>
                <td className="px-3 py-3">{formatDate(row.last)}</td>
                <td className="px-3 py-3">{money(row.spent)}</td>
                <td className="px-3 py-3">{money(row.owed)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
