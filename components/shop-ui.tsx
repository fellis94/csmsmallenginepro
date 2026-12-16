import { cn } from "@/lib/utils";
import { METHOD_LABEL, PO_LABEL, STAGE_LABEL, type PaymentMethod, type PoStatus, type Stage } from "@/lib/types";

export const inputClass =
  "w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-3 text-base text-white outline-none placeholder:text-zinc-500 focus:border-emerald-500";

export function PrimaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn("w-full rounded-2xl bg-emerald-600 px-4 py-4 text-lg font-semibold text-white active:bg-emerald-700 disabled:opacity-40", className)}
      {...props}
    />
  );
}

export function SecondaryButton({ className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn("w-full rounded-2xl border border-zinc-700 px-4 py-4 text-lg font-semibold text-zinc-100 active:bg-zinc-800 disabled:opacity-40", className)}
      {...props}
    />
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("rounded-3xl border border-zinc-800 bg-zinc-900", className)}>{children}</section>;
}

export function PageHeader({ title, lede }: { title: string; lede?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold tracking-tight text-white">{title}</h1>
      {lede ? <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">{lede}</p> : null}
    </header>
  );
}

export function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Panel className="p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
      {detail ? <p className="mt-1 text-sm text-zinc-400">{detail}</p> : null}
    </Panel>
  );
}

export function SamplePill() {
  return (
    <span className="rounded-full bg-amber-900/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-300">
      Sample
    </span>
  );
}

const stageTone: Record<Stage, string> = {
  new: "bg-zinc-800 text-zinc-300",
  quoted: "bg-sky-950 text-sky-300",
  scheduled: "bg-emerald-950 text-emerald-300",
  working: "bg-amber-950 text-amber-200",
  done: "bg-orange-950 text-orange-200",
  paid: "bg-emerald-500/15 text-emerald-300",
  lost: "bg-zinc-800 text-zinc-400",
};

export function StagePill({ stage }: { stage: Stage }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", stageTone[stage])}>{STAGE_LABEL[stage]}</span>;
}

const poTone: Record<PoStatus, string> = {
  draft: "bg-zinc-800 text-zinc-300",
  sent: "bg-sky-950 text-sky-300",
  received: "bg-emerald-500/15 text-emerald-300",
};

export function PoPill({ status }: { status: PoStatus }) {
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-medium", poTone[status])}>{PO_LABEL[status]}</span>;
}

export function MethodPill({ method }: { method: PaymentMethod }) {
  return <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-200">{METHOD_LABEL[method]}</span>;
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs font-medium text-zinc-400">{label}</span>
      {children}
    </label>
  );
}
