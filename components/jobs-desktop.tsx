"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { StageSelect } from "@/components/stage-select";
import { useShop } from "@/components/shop-provider";
import { formatDate, money } from "@/lib/format";
import { customerById, equipmentById, equipmentLabel, jobNumber } from "@/lib/lookups";
import { jobBalance, priceQuote } from "@/lib/money";
import { LEAD_SOURCES, STAGES, STAGE_LABEL, type Job, type Stage } from "@/lib/types";

type SortKey = "number" | "customer" | "phone" | "machine" | "problem" | "stage" | "scheduled" | "total" | "balance" | "updated";

function jobTotal(job: Job, laborRate: number, tripFee: number, minimumCharge: number): number {
  if (job.invoiceAmount != null) return job.invoiceAmount;
  return priceQuote(job, { shopName: "", laborRate, tripFee, minimumCharge, weeklyGoal: 0, hoursLabel: "", serviceModel: "mobile", serviceArea: "" }).total;
}

function updated(job: Job): string {
  return job.updatedOn || job.invoiceDate || job.scheduledDate || job.createdOn;
}

export function JobsDesktop() {
  const shop = useShop();
  const { state } = shop;
  const [mode, setMode] = useState<"table" | "board">("table");
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState<Stage | "all">("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [moneyFilter, setMoneyFilter] = useState<"all" | "owed" | "paid">("all");
  const [source, setSource] = useState("all");
  const [sort, setSort] = useState<SortKey>("updated");
  const [dir, setDir] = useState<"asc" | "desc">("desc");

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = state.jobs.filter((job) => {
      if (stage !== "all" && job.stage !== stage) return false;
      if (source !== "all" && job.leadSource !== source) return false;
      const balance = jobBalance(job);
      if (moneyFilter === "owed" && balance <= 0) return false;
      if (moneyFilter === "paid" && job.stage !== "paid") return false;
      const day = job.scheduledDate || job.createdOn;
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (!needle) return true;
      const customer = customerById(state, job.customerId);
      const machine = job.equipmentIds.map((id) => equipmentById(state, id)).filter((item) => item != null).map((item) => `${item.make} ${item.model} ${item.serial}`).join(" ");
      const hay = `${jobNumber(job)} ${customer?.name ?? ""} ${customer?.phone ?? ""} ${machine} ${job.title}`.toLowerCase();
      return hay.includes(needle);
    });
    const value = (job: Job): string | number => {
      const customer = customerById(state, job.customerId);
      const unit = equipmentById(state, job.equipmentIds[0] ?? null);
      if (sort === "number") return jobNumber(job);
      if (sort === "customer") return customer?.name ?? "";
      if (sort === "phone") return customer?.phone ?? "";
      if (sort === "machine") return unit ? equipmentLabel(unit) : "";
      if (sort === "problem") return job.title;
      if (sort === "stage") return job.stage;
      if (sort === "scheduled") return job.scheduledDate ?? "";
      if (sort === "total") return jobTotal(job, state.settings.laborRate, state.settings.tripFee, state.settings.minimumCharge);
      if (sort === "balance") return jobBalance(job);
      return updated(job);
    };
    return [...filtered].sort((a, b) => {
      const left = value(a);
      const right = value(b);
      const order = typeof left === "number" && typeof right === "number" ? left - right : String(left).localeCompare(String(right));
      return dir === "asc" ? order : -order;
    });
  }, [state, query, stage, from, to, moneyFilter, source, sort, dir]);

  function toggle(key: SortKey) {
    if (sort === key) setDir((current) => (current === "asc" ? "desc" : "asc"));
    else {
      setSort(key);
      setDir(key === "total" || key === "balance" || key === "updated" || key === "scheduled" ? "desc" : "asc");
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Jobs</h1>
          <p className="text-sm text-zinc-400">{rows.length} shown</p>
        </div>
        <div className="flex rounded-xl bg-zinc-900 p-1">
          <button type="button" onClick={() => setMode("table")} className={`rounded-lg px-3 py-1.5 text-sm ${mode === "table" ? "bg-emerald-600" : "text-zinc-300"}`}>Table</button>
          <button type="button" onClick={() => setMode("board")} className={`rounded-lg px-3 py-1.5 text-sm ${mode === "board" ? "bg-emerald-600" : "text-zinc-300"}`}>Board</button>
        </div>
      </div>
      <div className="mb-4 grid gap-2 lg:grid-cols-6">
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search jobs" className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm lg:col-span-2" />
        <select value={stage} onChange={(event) => setStage(event.target.value as Stage | "all")} className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm">
          <option value="all">All stages</option>
          {STAGES.map((item) => <option key={item} value={item}>{STAGE_LABEL[item]}</option>)}
        </select>
        <select value={moneyFilter} onChange={(event) => setMoneyFilter(event.target.value as "all" | "owed" | "paid")} className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm">
          <option value="all">Owed or paid</option>
          <option value="owed">Balance owed</option>
          <option value="paid">Paid</option>
        </select>
        <select value={source} onChange={(event) => setSource(event.target.value)} className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm">
          <option value="all">All lead sources</option>
          {LEAD_SOURCES.map((item) => <option key={item}>{item}</option>)}
        </select>
        <div className="flex gap-2">
          <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="From date" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2 py-2 text-sm" />
          <input type="date" value={to} onChange={(event) => setTo(event.target.value)} aria-label="To date" className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-2 py-2 text-sm" />
        </div>
      </div>
      {mode === "table" ? (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <Head label="Job #" sortKey="number" sort={sort} onSort={toggle} />
                <Head label="Customer" sortKey="customer" sort={sort} onSort={toggle} />
                <Head label="Phone" sortKey="phone" sort={sort} onSort={toggle} />
                <Head label="Machine" sortKey="machine" sort={sort} onSort={toggle} />
                <Head label="Problem" sortKey="problem" sort={sort} onSort={toggle} />
                <Head label="Stage" sortKey="stage" sort={sort} onSort={toggle} />
                <Head label="Scheduled" sortKey="scheduled" sort={sort} onSort={toggle} />
                <Head label="Total" sortKey="total" sort={sort} onSort={toggle} />
                <Head label="Balance" sortKey="balance" sort={sort} onSort={toggle} />
                <Head label="Updated" sortKey="updated" sort={sort} onSort={toggle} />
              </tr>
            </thead>
            <tbody>
              {rows.map((job) => {
                const customer = customerById(state, job.customerId);
                const units = job.equipmentIds.map((id) => equipmentById(state, id)).filter((item) => item != null);
                const total = jobTotal(job, state.settings.laborRate, state.settings.tripFee, state.settings.minimumCharge);
                const balance = jobBalance(job);
                return (
                  <tr key={job.id} className="border-t border-zinc-800 hover:bg-zinc-900/60">
                    <td className="px-3 py-3 font-mono text-xs"><Link href={`/pipeline/${job.id}`} className="text-emerald-400">{jobNumber(job)}</Link></td>
                    <td className="px-3 py-3"><Link href={`/customers/${job.customerId}`} className="text-zinc-100 hover:text-emerald-300">{customer?.name ?? "—"}</Link></td>
                    <td className="px-3 py-3 text-zinc-300">{customer?.phone || "—"}</td>
                    <td className="px-3 py-3 text-zinc-300">{units.map((unit) => `${equipmentLabel(unit)}${unit.serial ? ` · ${unit.serial}` : ""}`).join(", ") || "—"}</td>
                    <td className="px-3 py-3"><Link href={`/pipeline/${job.id}`} className="hover:text-emerald-300">{job.title}</Link></td>
                    <td className="px-3 py-3"><StageSelect jobId={job.id} stage={job.stage} className="h-8 w-[9.5rem] px-2 text-xs" /></td>
                    <td className="px-3 py-3 text-zinc-300">{job.scheduledDate ? formatDate(job.scheduledDate) : "—"}</td>
                    <td className="px-3 py-3">{money(total)}</td>
                    <td className="px-3 py-3">{money(balance)}</td>
                    <td className="px-3 py-3 text-zinc-400">{formatDate(updated(job))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {rows.length === 0 ? <p className="px-4 py-8 text-center text-sm text-zinc-500">No jobs match these filters.</p> : null}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {STAGES.map((item) => (
            <div key={item} className="min-w-0 rounded-2xl bg-zinc-900/70 p-2">
              <p className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">{STAGE_LABEL[item]}</p>
              <div className="space-y-2">
                {rows.filter((job) => job.stage === item).map((job) => {
                  const customer = customerById(state, job.customerId);
                  return (
                    <div key={job.id} className="rounded-xl border border-zinc-800 bg-zinc-950 p-2">
                      <StageSelect jobId={job.id} stage={job.stage} className="h-8 px-2 text-xs" />
                      <Link href={`/pipeline/${job.id}`} className="mt-2 block hover:text-emerald-300">
                        <p className="text-sm font-semibold">{customer?.name ?? "Job"}</p>
                        <p className="truncate text-xs text-zinc-400">{job.title}</p>
                        <p className="mt-1 font-mono text-[10px] text-zinc-500">{jobNumber(job)}</p>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Head({ label, sortKey, sort, onSort }: { label: string; sortKey: SortKey; sort: SortKey; onSort: (key: SortKey) => void }) {
  return (
    <th className="px-3 py-3 font-medium">
      <button type="button" onClick={() => onSort(sortKey)} className="hover:text-white">
        {label}{sort === sortKey ? " •" : ""}
      </button>
    </th>
  );
}
