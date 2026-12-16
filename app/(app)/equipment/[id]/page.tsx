"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useShop } from "@/components/shop-provider";
import { PartsLookupLinks } from "@/components/parts-lookup-links";
import { ServiceHistory } from "@/components/service-history";
import { PageHeader, Panel, SamplePill } from "@/components/shop-ui";
import { formatDate } from "@/lib/format";
import { customerName, equipmentLabel, jobsForUnit, lastServiceForUnit } from "@/lib/lookups";

export default function EquipmentDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const shop = useShop();
  const unit = shop.state.equipment.find((item) => item.id === id);
  if (!unit) {
    return (
      <div>
        <PageHeader title="Equipment not found" />
        <Link href="/equipment" className="text-emerald-400">Back to equipment</Link>
      </div>
    );
  }
  const jobs = jobsForUnit(shop.state, unit.id);
  const facts = [
    ["Type", unit.type || "—"],
    ["Year", unit.year ? String(unit.year) : "—"],
    ["Make", unit.make || "—"],
    ["Model", unit.model || "—"],
    ["Serial number", unit.serial || "—"],
    ["Last service", formatDate(lastServiceForUnit(shop.state, unit.id))],
  ];

  return (
    <div>
      <PageHeader title={equipmentLabel(unit)} lede={`${unit.type}. Service history for this unit only. Quotes and invoices are billed to the customer.`} />
      <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
        {unit.sample ? <SamplePill /> : null}
        <span className="text-zinc-400">Belongs to</span>
        <Link href={`/customers/${unit.customerId}`} className="text-emerald-400">{customerName(shop.state, unit.customerId)}</Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Panel className="p-5">
          <dl className="space-y-3 text-sm">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs uppercase tracking-wide text-zinc-500">{label}</dt>
                <dd className="text-zinc-100">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-4">
            <PartsLookupLinks unit={unit} />
          </div>
        </Panel>
        <Panel className="p-5">
          <h2 className="mb-3 font-semibold">Service history</h2>
          <ServiceHistory jobs={jobs} />
        </Panel>
      </div>
    </div>
  );
}
