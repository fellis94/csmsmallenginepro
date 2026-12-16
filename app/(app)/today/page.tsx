"use client";

import Link from "next/link";
import { useShop } from "@/components/shop-provider";
import { Panel } from "@/components/shop-ui";
import { formatDate, formatShort, money, weekRange } from "@/lib/format";
import { customerName, jobNumber } from "@/lib/lookups";
import { arAging, collectedBetween, jobBalance } from "@/lib/money";

export default function TodayPage() {
  const shop = useShop();
  const { state, today } = shop;
  const week = weekRange(today);
  const collected = collectedBetween(state, week.start, week.end);
  const goal = state.settings.weeklyGoal;
  const progress = goal > 0 ? Math.min(100, Math.round((collected / goal) * 100)) : 0;
  const scheduled = state.jobs.filter((job) => job.scheduledDate === today && (job.stage === "scheduled" || job.stage === "working"));
  const waiting = state.jobs.filter((job) => job.stage === "new" || job.stage === "quoted");
  const owed = state.jobs.filter((job) => jobBalance(job) > 0);

  const recent = [...state.jobs].sort((a, b) => (b.updatedOn || b.createdOn).localeCompare(a.updatedOn || a.createdOn)).slice(0, 6);

  return (
    <>
    <div className="hidden gap-4 lg:grid lg:grid-cols-3">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4 lg:col-span-2">
        <h2 className="text-lg font-semibold">Today&apos;s schedule</h2>
        <div className="mt-3 space-y-2">
          {scheduled.length === 0 ? <p className="text-sm text-zinc-500">Nothing scheduled today.</p> : null}
          {scheduled.map((job) => (
            <JobLink key={job.id} href={`/pipeline/${job.id}`} title={customerName(state, job.customerId)} detail={`${job.scheduledTime || "Time not set"} · ${job.title}`} />
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="text-lg font-semibold">Weekly goal</h2>
        <p className="mt-2 text-3xl font-semibold">{money(collected)}</p>
        <p className="text-sm text-zinc-400">of {money(goal)} · {formatShort(week.start)} – {formatShort(week.end)}</p>
        <div className="mt-3 h-2 rounded-full bg-zinc-800">
          <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
        </div>
      </section>
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="text-lg font-semibold">Waiting on me</h2>
        <div className="mt-3 space-y-2">
          {waiting.length === 0 ? <p className="text-sm text-zinc-500">No quotes waiting.</p> : null}
          {waiting.map((job) => <JobLink key={job.id} href={`/pipeline/${job.id}`} title={customerName(state, job.customerId)} detail={job.title} />)}
        </div>
      </section>
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="mb-2 flex items-baseline justify-between text-lg font-semibold">Money owed <Link href="/invoices" className="text-sm font-normal text-emerald-400">{money(arAging(state, today).total)}</Link></h2>
        {owed.length === 0 ? <p className="text-sm text-zinc-500">Nobody owes you.</p> : null}
        {owed.slice(0, 5).map((job) => <JobLink key={job.id} href={`/pipeline/${job.id}`} title={customerName(state, job.customerId)} detail={money(jobBalance(job))} />)}
      </section>
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <h2 className="text-lg font-semibold">Recent jobs</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {recent.length === 0 ? <li className="text-zinc-500">No jobs yet.</li> : null}
          {recent.map((job) => (
            <li key={job.id}>
              <Link href={`/pipeline/${job.id}`} className="text-emerald-400">{jobNumber(job)} · {customerName(state, job.customerId)}</Link>
              <span className="text-zinc-500"> · {job.title}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
    <div className="mx-auto max-w-lg space-y-4 lg:hidden">
      <header>
        <p className="text-sm text-emerald-400">{formatDate(today)}</p>
        <h1 className="text-3xl font-bold tracking-tight">Today</h1>
      </header>
      <Link href="/new-job" className="block rounded-2xl bg-emerald-600 px-4 py-4 text-center text-lg font-semibold active:bg-emerald-700">
        New job
      </Link>
      <Panel className="p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">This week · {formatShort(week.start)} – {formatShort(week.end)}</p>
        <p className="mt-1 text-3xl font-semibold">{money(collected)}</p>
        <p className="text-sm text-zinc-400">of {money(goal)} goal</p>
        <div className="mt-3 h-2 rounded-full bg-zinc-800">
          <div className="h-2 rounded-full bg-emerald-500" style={{ width: `${progress}%` }} />
        </div>
      </Panel>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Scheduled today</h2>
        {scheduled.length === 0 ? <p className="text-sm text-zinc-500">Nothing on the calendar for today.</p> : null}
        <div className="space-y-2">
          {scheduled.map((job) => (
            <JobLink key={job.id} href={`/pipeline/${job.id}`} title={customerName(state, job.customerId)} detail={`${job.scheduledTime || "Time not set"} · ${job.title}`} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-lg font-semibold">Waiting on you</h2>
        {waiting.length === 0 ? <p className="text-sm text-zinc-500">No quotes waiting on a yes or no.</p> : null}
        <div className="space-y-2">
          {waiting.map((job) => (
            <JobLink key={job.id} href={`/pipeline/${job.id}`} title={customerName(state, job.customerId)} detail={job.title} />
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Money owed</h2>
          <Link href="/invoices" className="text-sm text-emerald-400">{money(arAging(state, today).total)}</Link>
        </div>
        {owed.length === 0 ? <p className="text-sm text-zinc-500">Nobody owes you right now.</p> : null}
        <div className="space-y-2">
          {owed.slice(0, 5).map((job) => (
            <JobLink key={job.id} href={`/pipeline/${job.id}`} title={customerName(state, job.customerId)} detail={money(jobBalance(job))} />
          ))}
        </div>
      </section>

      {state.customers.length === 0 && state.jobs.length === 0 ? (
        <p className="text-sm text-zinc-500">
          Set the labor rate, trip fee, and minimum in <Link href="/settings" className="text-emerald-400">Settings</Link> so the quote uses your numbers.
        </p>
      ) : null}
    </div>
    </>
  );
}

function JobLink({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <Link href={href} className="block rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-4 active:bg-zinc-800">
      <p className="text-lg font-semibold">{title}</p>
      <p className="text-sm text-zinc-400">{detail}</p>
    </Link>
  );
}
