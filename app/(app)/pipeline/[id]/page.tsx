"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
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
  return <JobCard job={job} />;
}
