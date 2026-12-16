"use client";

import Link from "next/link";
import { useState } from "react";
import { useShop } from "@/components/shop-provider";
import { PageHeader, Panel, SamplePill } from "@/components/shop-ui";
import { formatDate } from "@/lib/format";
import { customerName, equipmentLabel, lastServiceForUnit, searchEquipment } from "@/lib/lookups";

export default function EquipmentPage() {
  const shop = useShop();
  const [query, setQuery] = useState("");
  const units = searchEquipment(shop.state, query);

  return (
    <div>
      <PageHeader
        title="Machines"
        lede="Search by serial number or model. Each unit belongs to a customer. The customer is who gets the bill."
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Serial number or model"
        className="mb-4 w-full rounded-2xl border border-zinc-700 bg-zinc-900 px-5 py-4 outline-none focus:border-emerald-500"
      />
      <div className="mb-4 hidden overflow-x-auto rounded-2xl border border-zinc-800 lg:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900 text-xs uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-3 py-3">Make</th>
              <th className="px-3 py-3">Model</th>
              <th className="px-3 py-3">Serial</th>
              <th className="px-3 py-3">Owner</th>
              <th className="px-3 py-3">Last service</th>
            </tr>
          </thead>
          <tbody>
            {units.map((unit) => (
              <tr key={unit.id} className="border-t border-zinc-800">
                <td className="px-3 py-3"><Link href={`/equipment/${unit.id}`} className="text-emerald-400">{unit.make || "—"}</Link></td>
                <td className="px-3 py-3">{unit.model || "—"}</td>
                <td className="px-3 py-3 font-mono text-xs">{unit.serial || "—"}</td>
                <td className="px-3 py-3"><Link href={`/customers/${unit.customerId}`} className="hover:text-emerald-300">{customerName(shop.state, unit.customerId)}</Link></td>
                <td className="px-3 py-3">{formatDate(lastServiceForUnit(shop.state, unit.id))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Panel className="overflow-x-auto lg:hidden">
        <table className="w-full text-sm">
          <thead className="text-left text-zinc-500">
            <tr className="border-b border-zinc-800">
              <th className="px-4 py-3 font-medium">Unit</th>
              <th className="px-4 py-3 font-medium">Serial</th>
              <th className="px-4 py-3 font-medium">Customer</th>
              <th className="px-4 py-3 font-medium">Last service</th>
            </tr>
          </thead>
          <tbody>
            {units.map((unit) => (
              <tr key={unit.id} className="border-b border-zinc-800/80">
                <td className="px-4 py-3">
                  <Link href={`/equipment/${unit.id}`} className="text-emerald-400 hover:text-emerald-300">{equipmentLabel(unit)}</Link>
                  <p className="text-xs text-zinc-500">{unit.type}</p>
                </td>
                <td className="px-4 py-3 font-mono text-xs">
                  {unit.serial} {unit.sample ? <SamplePill /> : null}
                </td>
                <td className="px-4 py-3">
                  <Link href={`/customers/${unit.customerId}`} className="text-zinc-200">{customerName(shop.state, unit.customerId)}</Link>
                </td>
                <td className="px-4 py-3">{formatDate(lastServiceForUnit(shop.state, unit.id))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {units.length === 0 ? <p className="px-4 py-8 text-center text-zinc-500">No equipment matches that serial or model.</p> : null}
      </Panel>
    </div>
  );
}
