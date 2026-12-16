import Link from "next/link";
import { formatDate, money } from "@/lib/format";
import { serviceDate } from "@/lib/lookups";
import type { Job } from "@/lib/types";
import { StagePill } from "@/components/shop-ui";

export function ServiceHistory({ jobs }: { jobs: Job[] }) {
  if (jobs.length === 0) return <p className="text-sm text-zinc-500">No service on this unit yet.</p>;
  return (
    <ul className="space-y-3">
      {jobs.map((job) => (
        <li key={job.id} className="rounded-2xl border border-zinc-800 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href={`/pipeline/${job.id}`} className="font-medium text-emerald-400 hover:text-emerald-300">{job.title}</Link>
            <StagePill stage={job.stage} />
          </div>
          <p className="mt-1 text-zinc-400">Service date {formatDate(serviceDate(job) ?? job.createdOn)}</p>
          <p className="text-zinc-400">
            {job.invoiceAmount == null ? "Not invoiced" : `Invoice ${money(job.invoiceAmount)} on ${formatDate(job.invoiceDate)}`}
            <span> · billed to the customer</span>
          </p>
          {job.parts.length > 0 ? (
            <ul className="mt-2 text-zinc-500">
              {job.parts.map((part) => (
                <li key={part.id}>{part.qty} × {part.description}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-zinc-500">No parts on this visit.</p>
          )}
        </li>
      ))}
    </ul>
  );
}
