"use client";

import Link from "next/link";
import { useState } from "react";
import { JobsDesktop } from "@/components/jobs-desktop";
import { StageSelect } from "@/components/stage-select";
import { useShop } from "@/components/shop-provider";
import { PageHeader } from "@/components/shop-ui";
import { money } from "@/lib/format";
import { customerName } from "@/lib/lookups";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/types";

export default function PipelinePage() {
  const shop = useShop();
  const { state } = shop;
  const [stage, setStage] = useState<Stage | "all">("all");
  const jobs = state.jobs.filter((job) => stage === "all" || job.stage === stage);

  return (
    <>
    <div className="hidden lg:block">
      <JobsDesktop />
    </div>
    <div className="mx-auto max-w-lg lg:hidden">
      <PageHeader title="Jobs" lede="Look up a job. New work starts from Today." />
      <Link href="/new-job" className="mb-4 block rounded-2xl bg-emerald-600 px-4 py-3 text-center font-semibold">
        New job
      </Link>
      <div className="mb-4 flex gap-2 overflow-x-auto">
        <FilterChip active={stage === "all"} onClick={() => setStage("all")} label="All" />
        {STAGES.map((item) => (
          <FilterChip key={item} active={stage === item} onClick={() => setStage(item)} label={STAGE_LABEL[item]} />
        ))}
      </div>
      <div className="space-y-2">
        {jobs.length === 0 ? <p className="text-sm text-zinc-500">No jobs in this list.</p> : null}
        {jobs.map((job) => (
          <div key={job.id} className="rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-4">
            <div className="flex items-start justify-between gap-3">
              <Link href={`/pipeline/${job.id}`} className="min-w-0 flex-1">
                <p className="text-lg font-semibold">{customerName(state, job.customerId)}</p>
                <p className="text-sm text-zinc-400">{job.title}</p>
                <p className="text-sm text-zinc-500">{job.leadSource}{job.quotedAmount == null ? "" : ` · ${money(job.quotedAmount)}`}</p>
              </Link>
              <div className="w-36 shrink-0">
                <StageSelect jobId={job.id} stage={job.stage} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
    </>
  );
}

function FilterChip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={`shrink-0 rounded-full px-3 py-2 text-sm ${active ? "bg-emerald-600 text-white" : "bg-zinc-900 text-zinc-300"}`}>
      {label}
    </button>
  );
}
