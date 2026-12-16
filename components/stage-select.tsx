"use client";

import { useState } from "react";
import { useShop } from "@/components/shop-provider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { jobBalance, priceQuote } from "@/lib/money";
import { METHOD_LABEL, PAYMENT_METHODS, STAGES, STAGE_LABEL, type Job, type PaymentMethod, type Settings, type Stage } from "@/lib/types";
import { cn } from "@/lib/utils";

function isStage(value: string): value is Stage {
  return (STAGES as readonly string[]).includes(value);
}

function isMethod(value: string): value is PaymentMethod {
  return (PAYMENT_METHODS as readonly string[]).includes(value);
}

function needsPayment(job: Job, settings: Settings): boolean {
  if (job.invoiceAmount != null) return jobBalance(job) > 0;
  return priceQuote(job, settings).total > 0;
}

export function StageSelect({ jobId, stage, className }: { jobId: string; stage: Stage; className?: string }) {
  const shop = useShop();
  const job = shop.state.jobs.find((item) => item.id === jobId);
  const [askMethod, setAskMethod] = useState(false);

  function change(next: string) {
    if (!isStage(next) || next === stage) {
      setAskMethod(false);
      return;
    }
    if (next === "paid" && job && needsPayment(job, shop.state.settings)) {
      setAskMethod(true);
      return;
    }
    setAskMethod(false);
    shop.setJobStage(jobId, next);
  }

  return (
    <div className="space-y-2" onClick={(event) => event.stopPropagation()}>
      <Select value={stage} onValueChange={change}>
        <SelectTrigger aria-label="Job stage" className={cn("w-full", className)}>
          <SelectValue>{STAGE_LABEL[stage]}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {STAGES.map((item) => (
            <SelectItem key={item} value={item}>
              {STAGE_LABEL[item]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {askMethod ? (
        <Select
          onValueChange={(value) => {
            if (!isMethod(value)) return;
            shop.setJobStage(jobId, "paid", value);
            setAskMethod(false);
          }}
        >
          <SelectTrigger aria-label="Payment method" className={cn("w-full", className)}>
            <SelectValue placeholder="How was it paid?" />
          </SelectTrigger>
          <SelectContent>
            {PAYMENT_METHODS.map((method) => (
              <SelectItem key={method} value={method}>
                {METHOD_LABEL[method]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : null}
    </div>
  );
}
