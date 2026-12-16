"use client";

import { createContext, useContext, useRef, useState } from "react";
import {
  addCustomer,
  addEquipment,
  addFlip,
  setJobEquipment,
  addManualJobPart,
  addManualPart,
  addPartToFlip,
  addPartToJob,
  addPartToVendorDraft,
  buildQuote,
  convertToInvoice,
  addVendor,
  logLead,
  markLost,
  scheduleJob,
  startJob,
  startQuotedJob,
  markPaid,
  markPoReceived,
  markPoSent,
  removeJobPart,
  reopenQuote,
  reorderLowStock,
  resolveApproval,
  saveSettings,
  setJobStage,
  startQuote,
  deleteJob,
  updateCustomer,
  updateEquipment,
  updateFlip,
  updateJob,
  updateJobLine,
  updatePart,
} from "@/lib/actions";
import { chicagoToday } from "@/lib/format";
import type { Customer, Equipment, Flip, Part, PaymentMethod, Settings, ShopState, Stage, Vendor } from "@/lib/types";

export type ShopEnv = {
  email: string;
  canImportSuppliers: boolean;
};

type Commit = (recipe: (state: ShopState) => ShopState) => void;

type ShopApi = {
  env: ShopEnv;
  state: ShopState;
  error: string;
  today: string;
  saveSettings: (patch: Partial<Settings>) => void;
  addVendor: (vendor: Vendor) => void;
  startQuotedJob: (input: Parameters<typeof startQuotedJob>[1]) => void;
  buildQuote: (jobId: string) => void;
  markLost: (jobId: string) => void;
  scheduleJob: (jobId: string, date: string, time: string) => void;
  startJob: (jobId: string) => void;
  addManualJobPart: (jobId: string, input: Parameters<typeof addManualJobPart>[2]) => void;
  addCustomer: (customer: Customer) => void;
  addEquipment: (equipment: Equipment) => void;
  logLead: (input: Parameters<typeof logLead>[1]) => void;
  setJobEquipment: (jobId: string, equipmentIds: string[], equipment: Equipment | null) => void;
  startQuote: (input: Parameters<typeof startQuote>[1]) => void;
  updateJob: (jobId: string, patch: Parameters<typeof updateJob>[2]) => void;
  updateCustomer: (customerId: string, patch: Parameters<typeof updateCustomer>[2]) => void;
  updateEquipment: (equipmentId: string, patch: Parameters<typeof updateEquipment>[2]) => void;
  updateJobLine: (jobId: string, lineId: string, patch: Parameters<typeof updateJobLine>[3]) => void;
  deleteJob: (jobId: string) => void;
  addPartToJob: (jobId: string, partId: string, qty: number) => void;
  removeJobPart: (jobId: string, lineId: string) => void;
  convertToInvoice: (jobId: string) => void;
  reopenQuote: (jobId: string) => void;
  markPaid: (jobId: string, method: PaymentMethod) => void;
  setJobStage: (jobId: string, stage: Stage, method?: PaymentMethod) => void;
  resolveApproval: (id: string, status: "approved" | "passed") => void;
  addPartToVendorDraft: (partId: string, qty: number, jobId: string | null) => void;
  markPoSent: (poId: string) => void;
  markPoReceived: (poId: string) => void;
  reorderLowStock: () => void;
  updatePart: (partId: string, patch: { onHand?: number; reorderPoint?: number; reorderQty?: number }) => void;
  addManualPart: (part: Part) => void;
  addFlip: (flip: Flip) => void;
  updateFlip: (flipId: string, patch: Parameters<typeof updateFlip>[2]) => void;
  addPartToFlip: (flipId: string, partId: string, qty: number) => void;
};

const ShopContext = createContext<ShopApi | null>(null);

export function useShop(): ShopApi {
  const value = useContext(ShopContext);
  if (!value) throw new Error("Shop data is only available inside the shop.");
  return value;
}

function useApi(state: ShopState, commit: Commit, extras: Omit<ShopApi, keyof ReturnType<typeof actions> | "state" | "today">): ShopApi {
  const today = chicagoToday();
  return { ...extras, ...actions(commit, today), state, today };
}

function actions(commit: Commit, today: string) {
  return {
    saveSettings: (patch: Partial<Settings>) => commit((state) => saveSettings(state, patch)),
    addVendor: (vendor: Vendor) => commit((state) => addVendor(state, vendor)),
    startQuotedJob: (input: Parameters<typeof startQuotedJob>[1]) => commit((state) => startQuotedJob(state, input)),
    buildQuote: (jobId: string) => commit((state) => buildQuote(state, jobId)),
    markLost: (jobId: string) => commit((state) => markLost(state, jobId)),
    scheduleJob: (jobId: string, date: string, time: string) => commit((state) => scheduleJob(state, jobId, date, time)),
    startJob: (jobId: string) => commit((state) => startJob(state, jobId)),
    addManualJobPart: (jobId: string, input: Parameters<typeof addManualJobPart>[2]) =>
      commit((state) => addManualJobPart(state, jobId, input)),
    addCustomer: (customer: Customer) => commit((state) => addCustomer(state, customer)),
    addEquipment: (equipment: Equipment) => commit((state) => addEquipment(state, equipment)),
    logLead: (input: Parameters<typeof logLead>[1]) => commit((state) => logLead(state, input)),
    setJobEquipment: (jobId: string, equipmentIds: string[], equipment: Equipment | null) =>
      commit((state) => setJobEquipment(state, jobId, equipmentIds, equipment)),
    startQuote: (input: Parameters<typeof startQuote>[1]) => commit((state) => startQuote(state, input)),
    updateJob: (jobId: string, patch: Parameters<typeof updateJob>[2]) => commit((state) => updateJob(state, jobId, patch)),
    updateCustomer: (customerId: string, patch: Parameters<typeof updateCustomer>[2]) => commit((state) => updateCustomer(state, customerId, patch)),
    updateEquipment: (equipmentId: string, patch: Parameters<typeof updateEquipment>[2]) => commit((state) => updateEquipment(state, equipmentId, patch)),
    updateJobLine: (jobId: string, lineId: string, patch: Parameters<typeof updateJobLine>[3]) =>
      commit((state) => updateJobLine(state, jobId, lineId, patch)),
    deleteJob: (jobId: string) => commit((state) => deleteJob(state, jobId)),
    addPartToJob: (jobId: string, partId: string, qty: number) => commit((state) => addPartToJob(state, jobId, partId, qty)),
    removeJobPart: (jobId: string, lineId: string) => commit((state) => removeJobPart(state, jobId, lineId)),
    convertToInvoice: (jobId: string) => commit((state) => convertToInvoice(state, jobId, today)),
    reopenQuote: (jobId: string) => commit((state) => reopenQuote(state, jobId)),
    markPaid: (jobId: string, method: PaymentMethod) => commit((state) => markPaid(state, jobId, method, today)),
    setJobStage: (jobId: string, stage: Stage, method?: PaymentMethod) =>
      commit((state) => setJobStage(state, jobId, stage, today, method)),
    resolveApproval: (id: string, status: "approved" | "passed") => commit((state) => resolveApproval(state, id, status, today)),
    addPartToVendorDraft: (partId: string, qty: number, jobId: string | null) =>
      commit((state) => addPartToVendorDraft(state, partId, qty, jobId, today)),
    markPoSent: (poId: string) => commit((state) => markPoSent(state, poId, today)),
    markPoReceived: (poId: string) => commit((state) => markPoReceived(state, poId, today)),
    reorderLowStock: () => commit((state) => reorderLowStock(state, today)),
    updatePart: (partId: string, patch: { onHand?: number; reorderPoint?: number; reorderQty?: number }) =>
      commit((state) => updatePart(state, partId, patch)),
    addManualPart: (part: Part) => commit((state) => addManualPart(state, part)),
    addFlip: (flip: Flip) => commit((state) => addFlip(state, flip)),
    updateFlip: (flipId: string, patch: Parameters<typeof updateFlip>[2]) => commit((state) => updateFlip(state, flipId, patch, today)),
    addPartToFlip: (flipId: string, partId: string, qty: number) => commit((state) => addPartToFlip(state, flipId, partId, qty)),
  };
}

function DatabaseShop({
  initial,
  env,
  children,
}: {
  initial: ShopState;
  env: ShopEnv;
  children: React.ReactNode;
}) {
  const [state, setState] = useState(initial);
  const [error, setError] = useState("");
  const latest = useRef(initial);
  const chain = useRef(Promise.resolve());

  function commit(recipe: (current: ShopState) => ShopState) {
    const next = recipe(latest.current);
    latest.current = next;
    setState(next);
    chain.current = chain.current
      .then(async () => {
        const response = await fetch("/api/shop", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(latest.current),
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null;
          setError(body?.error ?? "Could not save to the database.");
        }
      })
      .catch(() => setError("Could not save to the database."));
  }

  const api = useApi(state, commit, { env, error });
  return <ShopContext.Provider value={api}>{children}</ShopContext.Provider>;
}

export function ShopProvider({
  initial,
  env,
  children,
}: {
  initial: ShopState;
  env: ShopEnv;
  children: React.ReactNode;
}) {
  return <DatabaseShop initial={initial} env={env}>{children}</DatabaseShop>;
}
