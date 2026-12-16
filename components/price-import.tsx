"use client";

import { useEffect, useRef, useState } from "react";
import { useShop } from "@/components/shop-provider";
import { Field, inputClass } from "@/components/shop-ui";
import { PRICE_FIELDS, ROTARY_COLUMNS, guessColumnMap, type PriceField } from "@/lib/price-columns";

const BATCH = 300;

type Totals = { added: number; updated: number; skipped: number; blankPrices: number; discontinued: number; errors: { row: number; message: string }[] };

export function PriceImport() {
  const shop = useShop();
  const rowsRef = useRef<string[][]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [preview, setPreview] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<PriceField, string> | null>(null);
  const [fileName, setFileName] = useState("");
  const [rowCount, setRowCount] = useState(0);
  const [vendorId, setVendorId] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [totals, setTotals] = useState<Totals | null>(null);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [crossRefCount, setCrossRefCount] = useState<number | null>(null);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/shop/price-book?q=");
      const body = (await response.json().catch(() => null)) as { count?: number; crossRefCount?: number } | null;
      if (body?.count != null) setSavedCount(body.count);
      if (body?.crossRefCount != null) setCrossRefCount(body.crossRefCount);
    })();
  }, []);

  async function readFile(file: File) {
    setError("");
    setTotals(null);
    const XLSX = await import("xlsx");
    const book = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const sheet = book.Sheets[book.SheetNames[0]];
    const grid = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, { header: 1, raw: false, defval: "" });
    const headerRow = (grid[0] ?? []).map((cell, index) => String(cell || `Column ${index + 1}`));
    const body = grid.slice(1).map((row) => row.map((cell) => String(cell ?? "")));
    rowsRef.current = body;
    setHeaders(headerRow);
    setPreview(body.slice(0, 8));
    setRowCount(body.length);
    setMapping(guessColumnMap(headerRow));
    setFileName(file.name);
  }

  function cell(row: string[], field: PriceField): string {
    const header = mapping?.[field];
    if (!header) return "";
    const index = headers.indexOf(header);
    return index < 0 ? "" : row[index] ?? "";
  }

  async function runImport() {
    if (!mapping?.partNumber) {
      setError("Map the part # column before importing.");
      return;
    }
    if (!vendorId && !vendorName.trim()) {
      setError("Choose a vendor, or type a new vendor name.");
      return;
    }
    setError("");
    setTotals(null);
    const rows = rowsRef.current;
    const sum: Totals = { added: 0, updated: 0, skipped: 0, blankPrices: 0, discontinued: 0, errors: [] };
    for (let start = 0; start < rows.length; start += BATCH) {
      const slice = rows.slice(start, start + BATCH);
      setProgress(`Saving ${Math.min(start + slice.length, rows.length)} of ${rows.length}`);
      const response = await fetch("/api/shop/price-book/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId,
          vendorName,
          rows: slice.map((row, index) => ({
            row: start + index + 2,
            partNumber: cell(row, "partNumber"),
            description: cell(row, "description"),
            dealerCost: cell(row, "dealerCost"),
            listPrice: cell(row, "listPrice"),
            upc: cell(row, "upc"),
            category: cell(row, "category"),
            packQty: cell(row, "packQty"),
            supersededBy: cell(row, "supersededBy"),
          })),
        }),
      });
      const body = (await response.json().catch(() => null)) as (Totals & { error?: string }) | null;
      if (!response.ok || !body) {
        setError(body?.error ?? "A batch failed. Rows already saved are in the price book.");
        setTotals(sum);
        setProgress("");
        return;
      }
      sum.added += body.added;
      sum.updated += body.updated;
      sum.skipped += body.skipped;
      sum.blankPrices += body.blankPrices ?? 0;
      sum.discontinued += body.discontinued ?? 0;
      sum.errors.push(...(body.errors ?? []).map((item) => ({ row: item.row, message: item.message })));
    }
    setTotals(sum);
    setProgress("");
    const countResponse = await fetch("/api/shop/price-book?q=");
    const countBody = (await countResponse.json().catch(() => null)) as { count?: number; crossRefCount?: number } | null;
    if (countBody?.count != null) setSavedCount(countBody.count);
    if (countBody?.crossRefCount != null) setCrossRefCount(countBody.crossRefCount);
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-semibold">Import price file</h2>
        <p className="mt-1 text-sm leading-6 text-zinc-400">
          CSV or Excel. The file stays in this browser until you import it. Rows are saved for this shop only, matched to the vendor by part number. A large file is sent in batches.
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
          <p className="text-sm text-zinc-300">{fileName}: {rowCount.toLocaleString()} data rows. Map the columns, then import.</p>
          <button
            type="button"
            className="rounded-xl border border-emerald-800 px-4 py-2 text-sm text-emerald-300"
            onClick={() => {
              const next = { ...mapping };
              for (const field of PRICE_FIELDS) {
                const wanted = ROTARY_COLUMNS[field.key];
                next[field.key] = headers.includes(wanted) ? wanted : "";
              }
              setMapping(next);
              setVendorName("Rotary");
              setVendorId("");
            }}
          >
            Rotary price file
          </button>
          <p className="text-xs leading-5 text-zinc-500">
            Rotary&apos;s file uses Class, Item, Desc, RD100, and Sugg List. Item stays the vendor part number, including leading zeros. RD100 is dealer cost. Sugg List is the default job price. Discontinued rows stay in the file and stay out of job search.
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Vendor">
              <select className={inputClass} value={vendorId} onChange={(event) => setVendorId(event.target.value)}>
                <option value="">New vendor name below</option>
                {shop.state.vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Or new vendor name">
              <input className={inputClass} value={vendorName} placeholder="Rotary" onChange={(event) => setVendorName(event.target.value)} />
            </Field>
            {PRICE_FIELDS.map((field) => (
              <Field key={field.key} label={field.label}>
                <select
                  className={inputClass}
                  value={mapping[field.key]}
                  onChange={(event) => setMapping({ ...mapping, [field.key]: event.target.value })}
                >
                  <option value="">{field.required ? "Choose a column" : "Skip"}</option>
                  {headers.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
              </Field>
            ))}
          </div>
          <div className="overflow-x-auto rounded-xl border border-zinc-800">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="bg-zinc-950 text-zinc-500">
                <tr>
                  {PRICE_FIELDS.map((field) => <th key={field.key} className="px-2 py-2">{field.label}</th>)}
                </tr>
              </thead>
              <tbody>
                {preview.map((row, index) => (
                  <tr key={index} className="border-t border-zinc-800">
                    {PRICE_FIELDS.map((field) => <td key={field.key} className="px-2 py-2 text-zinc-300">{cell(row, field.key) || "—"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button type="button" onClick={() => void runImport()} disabled={Boolean(progress)} className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold disabled:opacity-50">
            {progress || "Import into this shop"}
          </button>
        </>
      ) : null}
      {savedCount != null ? (
        <p className="text-sm text-zinc-400">
          {savedCount.toLocaleString()} prices saved for this shop.
          {crossRefCount != null ? ` ${crossRefCount.toLocaleString()} cross-references saved.` : ""}
        </p>
      ) : null}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      {totals ? (
        <div className="rounded-xl border border-zinc-800 p-3 text-sm">
          <p>Added {totals.added.toLocaleString()}. Updated {totals.updated.toLocaleString()}. Skipped {totals.skipped.toLocaleString()}. Blank prices {totals.blankPrices.toLocaleString()}. Discontinued kept {totals.discontinued.toLocaleString()}. Errors {totals.errors.length.toLocaleString()}.</p>
          {totals.errors.slice(0, 8).map((item) => (
            <p key={`${item.row}-${item.message}`} className="text-amber-200">Row {item.row}: {item.message}</p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
