"use client";

import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { EditableField } from "@/components/editable";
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
          <EditableField label="Shop name" value={settings.shopName} onSave={(next) => { shop.saveSettings({ shopName: next }); return null; }} />
          <EditableField label="Hours" value={settings.hoursLabel} onSave={(next) => { shop.saveSettings({ hoursLabel: next }); return null; }} />
          <EditableField label="Service area" value={settings.serviceArea} onSave={(next) => { shop.saveSettings({ serviceArea: next }); return null; }} />
          <EditableField label="Labor rate ($/hr)" kind="number" value={String(settings.laborRate)} onSave={(next) => { shop.saveSettings({ laborRate: Number(next) }); return null; }} />
          <EditableField label="Trip fee ($)" kind="number" value={String(settings.tripFee)} onSave={(next) => { shop.saveSettings({ tripFee: Number(next) }); return null; }} />
          <EditableField label="Minimum charge ($)" kind="number" value={String(settings.minimumCharge)} onSave={(next) => { shop.saveSettings({ minimumCharge: Number(next) }); return null; }} />
          <EditableField label="Weekly collection goal" kind="number" value={String(settings.weeklyGoal)} onSave={(next) => { shop.saveSettings({ weeklyGoal: Number(next) }); return null; }} />
          <Field label="Default part price">
            <select
              className={inputClass}
              value={settings.priceSource === "markup" ? "markup" : "list"}
              onChange={(event) => shop.saveSettings({ priceSource: event.target.value === "markup" ? "markup" : "list" })}
            >
              <option value="list">Use list / retail price</option>
              <option value="markup">Dealer cost times markup</option>
            </select>
          </Field>
          <EditableField label="Markup percent" kind="number" value={String(settings.markupPercent ?? 0)} onSave={(next) => { shop.saveSettings({ markupPercent: Number(next) }); return null; }} />
          <p className="text-xs text-zinc-500">Markup is used only when the default price is dealer cost times markup. 30 means cost × 1.30. The price on a job can still be changed.</p>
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
