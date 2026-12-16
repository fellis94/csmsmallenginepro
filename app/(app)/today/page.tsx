"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel, SamplePill, Stat } from "@/components/shop-ui";
import { formatDate, formatShort, money, weekRange } from "@/lib/format";
import { customerName } from "@/lib/lookups";
import { agreedBooked, arAging, collectedBetween, lowStock } from "@/lib/money";

export default function TodayPage() {
  const shop = useShop();
  const { state, today } = shop;
  const week = weekRange(today);
  const collected = collectedBetween(state, week.start, week.end);
  const goal = state.settings.weeklyGoal;
  const progress = goal > 0 ? Math.min(100, Math.round((collected / goal) * 100)) : 0;
  const booked = agreedBooked(state);
  const aging = arAging(state, today);
  const waiting = state.jobs.filter((job) => job.nextReplyBy === "shop" && job.stage !== "paid");
  const low = lowStock(state);
  const pending = state.approvals.filter((item) => item.status === "pending");

  return (
    <div>
      <PageHeader
        title="Today"
        lede={`Week of ${formatShort(week.start)} – ${formatShort(week.end)}. Collected money against the weekly goal, work that is agreed or booked, and what is still owed.`}
      />
      {state.customers.length === 0 && state.jobs.length === 0 ? (
        <Panel className="mb-4 p-5">
          <h2 className="text-lg font-semibold">Getting started</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            This shop is empty. Set the shop name, hours, labor rate, trip fee, and minimum in Settings. Then add a customer and their equipment. Nothing from another shop is loaded here.
          </p>
          <Link href="/settings" className="mt-3 inline-block text-sm text-emerald-400">Open settings</Link>
        </Panel>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Panel className="p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Collected this week</p>
          <p className="mt-2 text-2xl font-semibold">{money(collected)}</p>
          <p className="mt-1 text-sm text-zinc-400">of {money(goal)} goal</p>
          <div className="mt-3 h-2 rounded-full bg-zinc-800">
            <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-2 text-xs text-zinc-500">{goal === 1500 ? "The $1,500 goal is a sample number. Change it in Settings." : `${progress}% of the goal.`}</p>
        </Panel>
        <Stat label="Agreed and booked" value={money(booked.total)} detail={`${booked.jobs.length} jobs still to do`} />
        <Stat label="Money owed" value={money(aging.total)} detail="Open invoices, all ages" />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel className="p-5">
          <h2 className="text-lg font-semibold">Approvals</h2>
          <p className="mt-1 text-sm text-zinc-400">One queue for replies, flip picks, and invoices.</p>
          <div className="mt-4 space-y-3">
            {pending.length === 0 ? <p className="text-sm text-zinc-500">Nothing waiting.</p> : null}
            {pending.map((item) => (
              <div key={item.id} className="rounded-2xl border border-zinc-800 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium">{item.title}</p>
                  {item.sample ? <SamplePill /> : null}
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{item.detail}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => shop.resolveApproval(item.id, "approved")} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-sm font-medium hover:bg-emerald-700">
                    Approve
                  </button>
                  <button type="button" onClick={() => shop.resolveApproval(item.id, "passed")} className="rounded-xl border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 hover:bg-zinc-800">
                    Pass
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel className="p-5">
            <h2 className="text-lg font-semibold">Shop owes the next reply</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {waiting.length === 0 ? <li className="text-zinc-500">Nobody is waiting on you.</li> : null}
              {waiting.map((job) => (
                <li key={job.id}>
                  <Link href={`/pipeline/${job.id}`} className="text-emerald-400 hover:text-emerald-300">
                    {customerName(state, job.customerId)}
                  </Link>
                  <span className="text-zinc-500"> · since {formatDate(job.nextReplySince)} · {job.title}</span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel className="p-5">
            <h2 className="text-lg font-semibold">Low stock</h2>
            <p className="mt-1 text-sm text-zinc-400">{low.length} sample parts are at or under the reorder point.</p>
            <Link href="/inventory" className="mt-3 inline-block text-sm text-emerald-400 hover:text-emerald-300">
              Open inventory
            </Link>
          </Panel>
        </div>
      </div>
    </div>
  );
}
