"use client";

import { useState } from "react";
import { nid } from "@/lib/actions";
import { useShop } from "@/components/shop-provider";
import { Field, PageHeader, Panel, SamplePill, inputClass } from "@/components/shop-ui";
import { formatDate, money } from "@/lib/format";
import { flipEconomics } from "@/lib/money";
import { FLIP_LABEL, FLIP_STAGES, type FlipStage } from "@/lib/types";

export default function FlipsPage() {
  const shop = useShop();
  const [title, setTitle] = useState("");
  const [cost, setCost] = useState("0");

  return (
    <div>
      <PageHeader
        title="Flips"
        lede="Found through sold. Profit is the sale price minus what you paid, the parts, and labor at the shop rate."
      />
      <Panel className="mb-4 p-5">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!title.trim()) return;
            shop.addFlip({
              id: nid("flip"),
              title: title.trim(),
              stage: "found",
              foundOn: shop.today,
              soldOn: null,
              purchaseCost: Number(cost) || 0,
              laborHours: 0,
              listedPrice: null,
              salePrice: null,
              parts: [],
              notes: "",
              sample: false,
            });
            setTitle("");
            setCost("0");
          }}
        >
          <Field label="What you found">
            <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} required />
          </Field>
          <Field label="Purchase cost">
            <input className={`${inputClass} w-28`} type="number" min="0" step="0.01" value={cost} onChange={(event) => setCost(event.target.value)} />
          </Field>
          <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium">Add flip</button>
        </form>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        {shop.state.flips.map((flip) => {
          const economics = flipEconomics(flip, shop.state.settings.laborRate);
          return (
            <Panel key={flip.id} className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{flip.title}</h2>
                {flip.sample ? <SamplePill /> : null}
              </div>
              <p className="mt-1 text-xs text-zinc-500">Found {formatDate(flip.foundOn)}{flip.soldOn ? ` · sold ${formatDate(flip.soldOn)}` : ""}</p>
              <label className="mt-3 block text-xs text-zinc-400">
                Stage
                <select
                  className={`${inputClass} mt-1`}
                  value={flip.stage}
                  onChange={(event) => shop.updateFlip(flip.id, { stage: event.target.value as FlipStage })}
                >
                  {FLIP_STAGES.map((stage) => (
                    <option key={stage} value={stage}>{FLIP_LABEL[stage]}</option>
                  ))}
                </select>
              </label>
              <dl className="mt-3 space-y-1 text-sm text-zinc-300">
                <div className="flex justify-between"><dt>Purchase</dt><dd>{money(flip.purchaseCost)}</dd></div>
                <div className="flex justify-between"><dt>Parts</dt><dd>{money(economics.partsCost)}</dd></div>
                <div className="flex justify-between"><dt>Labor</dt><dd>{money(economics.labor)}</dd></div>
                <div className="flex justify-between"><dt>In the flip</dt><dd>{money(economics.invested)}</dd></div>
                <div className="flex justify-between"><dt>Listed</dt><dd>{flip.listedPrice == null ? "—" : money(flip.listedPrice)}</dd></div>
                <div className="flex justify-between font-medium text-white">
                  <dt>{flip.salePrice == null ? "Profit if it sells at list" : "Profit"}</dt>
                  <dd>{money((flip.salePrice == null ? economics.potential : economics.profit) ?? 0)}</dd>
                </div>
              </dl>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Field label="Labor hours">
                  <input className={inputClass} type="number" min="0" step="0.25" defaultValue={flip.laborHours} key={`${flip.id}-h-${flip.laborHours}`} onBlur={(event) => shop.updateFlip(flip.id, { laborHours: Number(event.target.value) })} />
                </Field>
                <Field label="Sale price">
                  <input className={inputClass} type="number" min="0" step="0.01" defaultValue={flip.salePrice ?? ""} key={`${flip.id}-s-${flip.salePrice}`} onBlur={(event) => shop.updateFlip(flip.id, { salePrice: event.target.value === "" ? null : Number(event.target.value) })} />
                </Field>
              </div>
              {flip.parts.length ? (
                <ul className="mt-3 text-xs text-zinc-500">
                  {flip.parts.map((part) => (
                    <li key={part.id}>{part.qty} × {part.description}</li>
                  ))}
                </ul>
              ) : null}
            </Panel>
          );
        })}
      </div>
    </div>
  );
}
