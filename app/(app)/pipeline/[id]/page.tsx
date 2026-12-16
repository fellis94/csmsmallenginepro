"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { CustomerWorkspace } from "@/components/customer-workspace";
import { JobCard } from "@/components/job-card";
import { useShop } from "@/components/shop-provider";

export default function JobPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const shop = useShop();
  const job = shop.state.jobs.find((item) => item.id === id);
  if (!job) {
    return (
      <div>
        <p className="text-lg">Job not found.</p>
        <Link href="/today" className="text-emerald-400">Back to today</Link>
      </div>
    );
  }
  const customer = shop.state.customers.find((item) => item.id === job.customerId);
  return (
    <>
      <div className="lg:hidden">
        <JobCard job={job} />
      </div>
      {customer ? (
        <div className="hidden lg:block">
          <CustomerWorkspace customer={customer} focusJobId={job.id} />
        </div>
      ) : null}
    </>
  );
}
