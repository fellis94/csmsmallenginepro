"use client";

import { useRef, useState } from "react";
import { useShop } from "@/components/shop-provider";
import { Field, inputClass } from "@/components/shop-ui";

const FIELDS = [
  { key: "vendorPartNumber", label: "Vendor part #" },
  { key: "oemPartNumber", label: "OEM part #" },
  { key: "oemBrand", label: "OEM brand" },
  { key: "webDescription", label: "Full description" },
  { key: "category", label: "Class" },
] as const;

type FieldKey = (typeof FIELDS)[number]["key"];

const ROTARY_CROSS: Record<FieldKey, string> = {
  vendorPartNumber: "ItemPartNumber",
  oemPartNumber: "OEMPartNumber",
  oemBrand: "OEMBrand",
  webDescription: "ItemWebDescription",
  category: "ItemClassID",
};

const BATCH = 400;

export function CrossRefImport() {
  const shop = useShop();
  const rowsRef = useRef<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [preview, setPreview] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<FieldKey, string> | null>(null);
  const [fileName, setFileName] = useState("");
  const [rowCount, setRowCount] = useState(0);
  const [vendorId, setVendorId] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [totals, setTotals] = useState<{ added: number; updated: number; skipped: number; errors: number } | null>(null);

  function applyRotary(headerRow: string[]) {
    const next = { ...ROTARY_CROSS };
    for (const field of FIELDS) {
      if (!headerRow.includes(next[field.key])) next[field.key] = "";
    }
    setMapping(next);
    setVendorName("Rotary");
    setVendorId("");
  }

  async function readFile(file: File) {
    setError("");
    setTotals(null);
    const XLSX = await import("xlsx");
    const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const sheetName = book.SheetNames.find((name) => name.toLowerCase() === "item") ?? book.SheetNames[0];
    const grid = XLSX.utils.sheet_to_json<(string | number)[]>(book.Sheets[sheetName], { header: 1, raw: false, defval: "" });
    const headerRow = (grid[0] ?? []).map((cell, index) => String(cell || `Column ${index + 1}`));
    const body = grid.slice(1).filter((row) => row.some((cell) => String(cell).trim())).map((row) => row.map((cell) => String(cell ?? "")));
    rowsRef.current = body;
    setHeaders(headerRow);
    setPreview(body.slice(0, 5));
    setRowCount(body.length);
    setFileName(`${file.name} · ${sheetName}`);
    if (headerRow.includes("ItemPartNumber")) applyRotary(headerRow);
    else setMapping({ vendorPartNumber: "", oemPartNumber: "", oemBrand: "", webDescription: "", category: "" });
  }

  function cell(row: string[], field: FieldKey): string {
    const header = mapping?.[field];
    if (!header) return "";
    const index = headers.indexOf(header);
    return index < 0 ? "" : row[index] ?? "";
  }

  async function runImport() {
    if (!mapping?.vendorPartNumber || !mapping.oemPartNumber) {
      setError("Map the vendor part # and the OEM part #.");
      return;
    }
    if (!vendorId && !vendorName.trim()) {
      setError("Choose a vendor, or type a new vendor name.");
      return;
    }
    setError("");
    const rows = rowsRef.current;
    const sum = { added: 0, updated: 0, skipped: 0, errors: 0 };
    for (let start = 0; start < rows.length; start += BATCH) {
      const slice = rows.slice(start, start + BATCH);
      setProgress(`Saving ${Math.min(start + slice.length, rows.length).toLocaleString()} of ${rows.length.toLocaleString()}`);
      const response = await fetch("/api/shop/price-book/cross-ref", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId,
          vendorName,
          rows: slice.map((row, index) => ({
            row: start + index + 2,
            vendorPartNumber: cell(row, "vendorPartNumber"),
            oemPartNumber: cell(row, "oemPartNumber"),
            oemBrand: cell(row, "oemBrand"),
            webDescription: cell(row, "webDescription"),
            category: cell(row, "category"),
          })),
        }),
      });
      const body = (await response.json().catch(() => null)) as { added?: number; updated?: number; skipped?: number; errors?: unknown[]; error?: string } | null;
      if (!response.ok || !body) {
        setError(body?.error ?? "A batch failed. Rows already saved stay on this shop.");
        setTotals(sum);
        setProgress("");
        return;
      }
      sum.added += body.added ?? 0;
      sum.updated += body.updated ?? 0;
      sum.skipped += body.skipped ?? 0;
      sum.errors += body.errors?.length ?? 0;
    }
    setTotals(sum);
    setProgress("");
  }

  return (
    <div className="space-y-4 border-t border-zinc-800 pt-4">
      <div>
        <h2 className="font-semibold">Import OEM cross-reference</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">
          One vendor part can have many OEM numbers. Import this before or after the price file. The full description replaces the short one when both exist. Search ignores dashes and spaces.
        </p>
      </div>
      <input
        type="file"
        accept=".csv,.xlsx,.xls,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        className="block w-full text-sm text-zinc-300"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void readFile(file);
        }}
      />
      {mapping ? (
        <>
          <p className="text-sm text-zinc-300">{fileName}: {rowCount.toLocaleString()} data rows.</p>
          <button type="button" className="rounded-xl border border-emerald-800 px-4 py-2 text-sm text-emerald-300" onClick={() => applyRotary(headers)}>
            Rotary cross-reference
          </button>
          <p className="text-xs leading-5 text-zinc-500">Columns: ItemPartNumber, OEMPartNumber, OEMBrand, ItemWebDescription, ItemClassID. Sheet name Item.</p>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Vendor">
              <select className={inputClass} value={vendorId} onChange={(event) => setVendorId(event.target.value)}>
                <option value="">New vendor name below</option>
                {shop.state.vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
              </select>
            </Field>
            <Field label="Or new vendor name">
              <input className={inputClass} value={vendorName} placeholder="Rotary" onChange={(event) => setVendorName(event.target.value)} />
            </Field>
            {FIELDS.map((field) => (
              <Field key={field.key} label={field.label}>
                <select className={inputClass} value={mapping[field.key]} onChange={(event) => setMapping({ ...mapping, [field.key]: event.target.value })}>
                  <option value="">Skip</option>
                  {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                </select>
              </Field>
            ))}
          </div>
          <button type="button" onClick={() => void runImport()} disabled={Boolean(progress)} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold disabled:opacity-50">
            {progress || "Import cross-reference"}
          </button>
        </>
      ) : null}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {totals ? (
        <p className="text-sm">Added {totals.added.toLocaleString()}. Updated {totals.updated.toLocaleString()}. Skipped {totals.skipped.toLocaleString()}. Errors {totals.errors.toLocaleString()}.</p>
      ) : null}
      {preview.length && mapping ? <p className="text-xs text-zinc-500">Preview loaded ({preview.length} rows). Column {mapping.vendorPartNumber || "not mapped"} → vendor part.</p> : null}
    </div>
  );
}
