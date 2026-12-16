"use client";

import { useShop } from "@/components/shop-provider";
import { Field, inputClass } from "@/components/shop-ui";
import { equipmentLabel } from "@/lib/lookups";
import type { Equipment } from "@/lib/types";

export type UnitDraft = {
  type: string;
  year: string;
  make: string;
  model: string;
  serial: string;
};

export const emptyUnitDraft = (): UnitDraft => ({ type: "", year: "", make: "", model: "", serial: "" });

export function equipmentFromDraft(customerId: string, draft: UnitDraft | null, id: string): Equipment | null {
  if (!draft || !draft.make.trim() || !draft.model.trim() || !draft.serial.trim()) return null;
  const year = Number(draft.year);
  return {
    id,
    customerId,
    type: draft.type.trim() || "Equipment",
    year: Number.isInteger(year) && year > 1900 && year < 2100 ? year : null,
    make: draft.make.trim(),
    model: draft.model.trim(),
    serial: draft.serial.trim(),
    sample: false,
  };
}

export function EquipmentPicker({
  customerId,
  selected,
  onChange,
  draft,
  onDraft,
}: {
  customerId: string;
  selected: string[];
  onChange: (ids: string[]) => void;
  draft: UnitDraft | null;
  onDraft: (draft: UnitDraft | null) => void;
}) {
  const { state } = useShop();
  const units = state.equipment.filter((item) => item.customerId === customerId);

  if (!customerId) {
    return <p className="text-sm text-zinc-500">Pick the customer first, then choose their equipment.</p>;
  }

  function toggle(id: string) {
    onChange(selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id]);
  }

  return (
    <div className="space-y-3 md:col-span-2">
      <p className="text-xs font-medium text-zinc-400">Equipment on this job</p>
      {units.length === 0 ? <p className="text-sm text-zinc-500">This customer has no equipment yet.</p> : null}
      <ul className="space-y-1">
        {units.map((unit) => (
          <li key={unit.id}>
            <label className="flex items-center gap-2 text-sm text-zinc-200">
              <input type="checkbox" checked={selected.includes(unit.id)} onChange={() => toggle(unit.id)} />
              <span>{equipmentLabel(unit)}</span>
              <span className="font-mono text-xs text-zinc-500">{unit.serial}</span>
            </label>
          </li>
        ))}
      </ul>
      {draft ? (
        <div className="grid gap-2 md:grid-cols-3">
          <Field label="Type"><input className={inputClass} value={draft.type} onChange={(event) => onDraft({ ...draft, type: event.target.value })} placeholder="Mower" /></Field>
          <Field label="Year"><input className={inputClass} value={draft.year} onChange={(event) => onDraft({ ...draft, year: event.target.value })} placeholder="2021" /></Field>
          <Field label="Make"><input className={inputClass} value={draft.make} onChange={(event) => onDraft({ ...draft, make: event.target.value })} required /></Field>
          <Field label="Model"><input className={inputClass} value={draft.model} onChange={(event) => onDraft({ ...draft, model: event.target.value })} required /></Field>
          <Field label="Serial number"><input className={inputClass} value={draft.serial} onChange={(event) => onDraft({ ...draft, serial: event.target.value })} required /></Field>
        </div>
      ) : (
        <button type="button" onClick={() => onDraft(emptyUnitDraft())} className="rounded-xl border border-zinc-700 px-3 py-1.5 text-sm">
          Add equipment
        </button>
      )}
    </div>
  );
}
