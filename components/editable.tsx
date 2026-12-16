"use client";

import { useState } from "react";
import { inputClass } from "@/components/shop-ui";

export function EditableField({
  label,
  value,
  onSave,
  kind = "text",
  required = false,
}: {
  label: string;
  value: string;
  onSave: (next: string) => string | null;
  kind?: "text" | "number" | "textarea";
  required?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");

  function open() {
    setDraft(value);
    setError("");
    setEditing(true);
  }

  function save() {
    if (required && !draft.trim()) {
      setError(`${label} is required.`);
      return;
    }
    if (kind === "number" && (draft.trim() === "" || Number.isNaN(Number(draft)) || Number(draft) < 0)) {
      setError("Enter a number that is zero or more.");
      return;
    }
    const message = onSave(kind === "number" ? draft : draft);
    if (message) {
      setError(message);
      return;
    }
    setEditing(false);
  }

  if (!editing) {
    return (
      <div>
        <p className="text-xs font-medium text-zinc-500">{label}</p>
        <button type="button" onClick={open} className="mt-0.5 text-left text-sm text-zinc-100 hover:text-emerald-300">
          {value.trim() ? value : "—"} <span className="text-xs text-emerald-400">Edit</span>
        </button>
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-medium text-zinc-500">{label}</p>
      {kind === "textarea" ? (
        <textarea className={`${inputClass} mt-1`} rows={3} value={draft} onChange={(event) => setDraft(event.target.value)} />
      ) : (
        <input
          className={`${inputClass} mt-1`}
          type={kind === "number" ? "number" : "text"}
          min={kind === "number" ? 0 : undefined}
          step={kind === "number" ? "0.01" : undefined}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      )}
      {error ? <p className="mt-1 text-xs text-red-300">{error}</p> : null}
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={save} className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-medium">
          Save
        </button>
        <button type="button" onClick={() => setEditing(false)} className="rounded-xl border border-zinc-700 px-3 py-2 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}
