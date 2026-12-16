"use client";

import Link from "next/link";
import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, inputClass } from "@/components/shop-ui";
import { formatMonth, money, monthRange } from "@/lib/format";
import { vendorSpendRows } from "@/lib/money";
import type { VendorStatus } from "@/lib/types";

const statusLabel = {
  active: "Active",
  onboarding: "Onboarding",
  unconfirmed: "Unconfirmed",
  collections: "Collections",
} as const;

export default function VendorsPage() {
  const shop = useShop();
  const month = monthRange(shop.today).start.slice(0, 7);
  const spend = vendorSpendRows(shop.state);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [account, setAccount] = useState("");
  const [terms, setTerms] = useState("");

  return (
    <div>
      <PageHeader
        title="Vendors"
        lede="Suppliers for this shop. Add the ones you order from. Account numbers and reps stay on this shop."
      />
      <Panel className="mb-4 p-5">
        <form
          className="grid gap-3 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) return;
            shop.addVendor({
              id: nid("ven"),
              name: name.trim(),
              aliases: [],
              kind: "Supplier",
              website: website.trim() || null,
              address: null,
              orderHow: phone.trim() ? `Phone ${phone.trim()}` : "",
              accountNumber: account.trim() || null,
              program: null,
              repName: null,
              repPhone: phone.trim() || null,
              repEmail: null,
              secondaryContact: null,
              status: "active" satisfies VendorStatus,
              terms: terms.trim(),
              minimumNote: null,
              leadTime: "",
              cutoff: null,
              shippingNote: "",
              returnsNote: null,
              notes: "",
              confirmed: true,
            });
            setName("");
            setPhone("");
            setWebsite("");
            setAccount("");
            setTerms("");
          }}
        >
          <Field label="Supplier name"><input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} required /></Field>
          <Field label="Phone"><input className={inputClass} value={phone} onChange={(event) => setPhone(event.target.value)} /></Field>
          <Field label="Website"><input className={inputClass} value={website} onChange={(event) => setWebsite(event.target.value)} /></Field>
          <Field label="Account number"><input className={inputClass} value={account} onChange={(event) => setAccount(event.target.value)} /></Field>
          <div className="md:col-span-2">
            <Field label="Terms"><input className={inputClass} value={terms} onChange={(event) => setTerms(event.target.value)} /></Field>
          </div>
          <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium md:w-fit">Add vendor</button>
        </form>
      </Panel>
      <div className="grid gap-4">
        {shop.state.vendors.map((vendor) => {
          const monthSpend = spend.filter((row) => row.vendorId === vendor.id && row.month === month).reduce((sum, row) => sum + row.total, 0);
          const orders = shop.state.purchaseOrders.filter((order) => order.vendorId === vendor.id);
          return (
            <Panel key={vendor.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/vendors/${vendor.id}`} className="text-lg font-semibold text-emerald-400 hover:text-emerald-300">
                      {vendor.name}
                    </Link>
                    <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">{statusLabel[vendor.status]}</span>
                    {vendor.confirmed ? null : <span className="rounded-full bg-amber-900/50 px-2 py-0.5 text-xs text-amber-200">Needs confirmation</span>}
                  </div>
                  {vendor.aliases.length ? <p className="mt-1 text-xs text-zinc-500">Also heard as {vendor.aliases.join(", ")}</p> : null}
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">{vendor.notes}</p>
                </div>
                <div className="text-right text-sm">
                  <p className="text-zinc-500">This month</p>
                  <p className="text-lg font-semibold">{money(monthSpend)}</p>
                  <p className="text-zinc-500">{orders.length} orders</p>
                </div>
              </div>
              <dl className="mt-4 grid gap-2 text-sm text-zinc-300 md:grid-cols-3">
                <div>Account {vendor.accountNumber ?? "—"}</div>
                <div>{vendor.repName ?? "No rep on file"}</div>
                <div>{vendor.terms}</div>
              </dl>
            </Panel>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-zinc-500">Month shown is {formatMonth(month)}.</p>
    </div>
  );
}
