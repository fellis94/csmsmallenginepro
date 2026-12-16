"use client";

import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, inputClass } from "@/components/shop-ui";
import { CONFIRMED_HOURS } from "@/lib/types";

export default function SettingsPage() {
  const shop = useShop();
  const { settings } = shop.state;
  const { env, mode } = shop;

  return (
    <div>
      <PageHeader
        title="Shop settings"
        lede="Mobile service only. There is no shop drop-off. One labor rate covers every call."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="space-y-3 p-5">
          <h2 className="font-semibold">Confirmed</h2>
          <p className="text-sm leading-6 text-zinc-300">Hours: {CONFIRMED_HOURS}.</p>
          <p className="text-sm leading-6 text-zinc-300">Service area: {settings.serviceArea}. The truck goes to the customer. Do not collect a drop-off address.</p>
          <p className="text-sm leading-6 text-zinc-300">Labor is {settings.laborRate} dollars an hour. Trip fee is {settings.tripFee} dollars. A quote never prices the visit under {settings.minimumCharge} dollars, then parts are added.</p>
          <Field label="Weekly collection goal">
            <input className={inputClass} type="number" min="0" step="50" defaultValue={settings.weeklyGoal} key={settings.weeklyGoal} onBlur={(event) => shop.saveSettings({ weeklyGoal: Number(event.target.value) })} />
          </Field>
          <p className="text-xs text-zinc-500">The starting goal of $1,500 is a sample until you change it.</p>
          <Field label="Labor rate ($/hr)">
            <input className={inputClass} type="number" min="0" step="1" defaultValue={settings.laborRate} key={settings.laborRate} onBlur={(event) => shop.saveSettings({ laborRate: Number(event.target.value) })} />
          </Field>
          <Field label="Trip fee ($)">
            <input className={inputClass} type="number" min="0" step="1" defaultValue={settings.tripFee} key={settings.tripFee} onBlur={(event) => shop.saveSettings({ tripFee: Number(event.target.value) })} />
          </Field>
          <Field label="Minimum charge ($)">
            <input className={inputClass} type="number" min="0" step="1" defaultValue={settings.minimumCharge} key={settings.minimumCharge} onBlur={(event) => shop.saveSettings({ minimumCharge: Number(event.target.value) })} />
          </Field>
          <Field label="Hours shown on the shop">
            <input className={inputClass} defaultValue={settings.hoursLabel} key={settings.hoursLabel} onBlur={(event) => shop.saveSettings({ hoursLabel: event.target.value })} />
          </Field>
        </Panel>
        <Panel className="space-y-3 p-5">
          <h2 className="font-semibold">Sign-in and storage</h2>
          <p className="text-sm text-zinc-400">Add these in the Vercel project settings for csmsmallenginepro. Put them on Preview before Production. Production stays on main until this branch is approved.</p>
          <ul className="space-y-2 text-sm text-zinc-300">
            <li><code className="text-emerald-300">DATABASE_URL</code> — Postgres connection string from Vercel Storage (Neon). {env.database ? "Set." : "Not set. The shop is using sample data in this browser."}</li>
            <li><code className="text-emerald-300">CRM_PASSWORD</code> — the password for the owner sign-in. {env.passwordSet ? "Set." : env.demo ? "Not set. This preview still accepts demo-shop. Production will not." : "Not set. Sign-in stays closed until you add it."}</li>
            <li><code className="text-emerald-300">CRM_SESSION_SECRET</code> — a long random string that signs the login cookie. Required once CRM_PASSWORD is set. {env.sessionSecretSet ? "Set." : "Not set."}</li>
          </ul>
          <p className="text-sm text-zinc-400">This GitHub repo is public. The customers in the demo are fake. Make the repo private before typing in a real customer. Vendor account numbers in the directory are the shop accounts.</p>
          <p className="text-sm text-zinc-400">Storage right now: {mode === "database" ? "Postgres" : "this browser only"}{env.demo ? ". Demo sign-in is on." : "."}</p>
          <p className="text-sm leading-6 text-zinc-400">
            After DATABASE_URL is saved in Vercel, open the shop once while signed in. That first request creates the tables (customers, equipment with type, year, make, model, and serial, jobs billed to the customer, job_equipment, and job_parts) and loads the sample seed if the database is empty. There is no separate migration command. The SQL is also in db/migrations/001_shop.sql.
          </p>
          {mode === "demo" ? (
            <button
              type="button"
              onClick={() => shop.resetDemo()}
              className="rounded-xl border border-zinc-700 px-3 py-2 text-sm"
            >
              Reset sample data
            </button>
          ) : null}
        </Panel>
      </div>
    </div>
  );
}
