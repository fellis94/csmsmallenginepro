"use client";

import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, inputClass } from "@/components/shop-ui";
import { lookupLinks } from "@/lib/parts-lookup";
import type { PartsLookupLink } from "@/lib/types";

export default function SettingsPage() {
  const shop = useShop();
  const { settings } = shop.state;

  return (
    <div>
      <PageHeader
        title="Shop settings"
        lede="These belong to your shop only. A new shop starts blank. Signed in as the owner of this shop."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="space-y-3 p-5">
          <Field label="Shop name">
            <input className={inputClass} defaultValue={settings.shopName} key={settings.shopName} placeholder="Your shop name" onBlur={(event) => shop.saveSettings({ shopName: event.target.value })} />
          </Field>
          <Field label="Hours">
            <input className={inputClass} defaultValue={settings.hoursLabel} key={settings.hoursLabel} placeholder="9:00 AM – 5:00 PM, Monday through Saturday" onBlur={(event) => shop.saveSettings({ hoursLabel: event.target.value })} />
          </Field>
          <Field label="Service area">
            <input className={inputClass} defaultValue={settings.serviceArea} key={settings.serviceArea} placeholder="Towns you cover" onBlur={(event) => shop.saveSettings({ serviceArea: event.target.value })} />
          </Field>
          <Field label="Labor rate ($/hr)">
            <input className={inputClass} type="number" min="0" step="1" defaultValue={settings.laborRate} key={settings.laborRate} onBlur={(event) => shop.saveSettings({ laborRate: Number(event.target.value) })} />
          </Field>
          <Field label="Trip fee ($)">
            <input className={inputClass} type="number" min="0" step="1" defaultValue={settings.tripFee} key={settings.tripFee} onBlur={(event) => shop.saveSettings({ tripFee: Number(event.target.value) })} />
          </Field>
          <Field label="Minimum charge ($)">
            <input className={inputClass} type="number" min="0" step="1" defaultValue={settings.minimumCharge} key={settings.minimumCharge} onBlur={(event) => shop.saveSettings({ minimumCharge: Number(event.target.value) })} />
          </Field>
          <Field label="Weekly collection goal">
            <input className={inputClass} type="number" min="0" step="50" defaultValue={settings.weeklyGoal} key={settings.weeklyGoal} onBlur={(event) => shop.saveSettings({ weeklyGoal: Number(event.target.value) })} />
          </Field>
          <p className="text-xs text-zinc-500">Signed in as {shop.env.email}. This shop is mobile service: there is no drop-off address, and there is one labor rate.</p>
        </Panel>
        <Panel className="space-y-3 p-5">
          <h2 className="font-semibold">Suppliers</h2>
          {shop.env.canImportSuppliers ? (
            <>
              <p className="text-sm leading-6 text-zinc-400">
                This account can copy the Crafted Steel supplier directory into this shop. Other shops cannot see or import it.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const response = await fetch("/api/shop/import-vendors", { method: "POST" });
                  if (!response.ok) return;
                  window.location.reload();
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium"
              >
                Import Crafted Steel suppliers
              </button>
            </>
          ) : (
            <p className="text-sm leading-6 text-zinc-400">
              Add each supplier yourself on the Vendors page. Name, phone, website, account number, and terms are whatever you enter.
            </p>
          )}
          <p className="text-sm leading-6 text-zinc-400">Signed in as {shop.env.email}. Neon Auth holds the password. This shop&apos;s records stay in Postgres.</p>
        </Panel>
        <LookupSettings />
      </div>
    </div>
  );
}

function LookupSettings() {
  const shop = useShop();
  const [links, setLinks] = useState<PartsLookupLink[]>(() => lookupLinks(shop.state.settings));

  function update(next: PartsLookupLink[], persist = false) {
    setLinks(next);
    if (persist) shop.saveSettings({ partsLookupLinks: next });
  }

  return (
    <Panel className="space-y-3 p-5 lg:col-span-2">
      <h2 className="font-semibold">Parts lookup links</h2>
      <p className="text-sm leading-6 text-zinc-400">
        These open in a new tab. Use {"{query}"} for make and model, or {"{make}"}, {"{model}"}, and {"{serial}"} on their own. PartsTree is the default. Nothing is copied off the other site.
      </p>
      {links.map((link, index) => (
        <div key={link.id} className="grid gap-2 md:grid-cols-[1fr_2fr_auto]">
          <input
            className={inputClass}
            value={link.name}
            aria-label="Link name"
            onChange={(event) => update(links.map((item, itemIndex) => (itemIndex === index ? { ...item, name: event.target.value } : item)))}
            onBlur={() => shop.saveSettings({ partsLookupLinks: links })}
          />
          <input
            className={inputClass}
            value={link.urlTemplate}
            aria-label="Link address"
            placeholder="https://www.partstree.com/search/?term={query}&type=model"
            onChange={(event) => update(links.map((item, itemIndex) => (itemIndex === index ? { ...item, urlTemplate: event.target.value } : item)))}
            onBlur={() => shop.saveSettings({ partsLookupLinks: links })}
          />
          <button type="button" className="rounded-xl border border-zinc-700 px-3 py-2 text-sm" onClick={() => update(links.filter((item) => item.id !== link.id), true)}>
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        className="rounded-xl bg-zinc-800 px-4 py-3 text-sm font-medium"
        onClick={() => update([...links, { id: nid("link"), name: "", urlTemplate: "" }], true)}
      >
        Add a lookup link
      </button>
    </Panel>
  );
}
