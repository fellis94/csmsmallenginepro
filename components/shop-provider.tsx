"use client";

import { createContext, useContext, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  addCustomer,
  addEquipment,
  addFlip,
  setJobEquipment,
  addManualPart,
  addPartToFlip,
  addPartToJob,
  addPartToVendorDraft,
  convertToInvoice,
  logLead,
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
  updateFlip,
  updateJob,
  updatePart,
} from "@/lib/actions";
import { chicagoToday } from "@/lib/format";
import { isShopState } from "@/lib/guard";
import type { Customer, Equipment, Flip, Part, PaymentMethod, Settings, ShopState, Stage } from "@/lib/types";

const STORAGE_KEY = "csm-shop-demo-v1";

export type ShopEnv = {
  database: boolean;
  passwordSet: boolean;
  sessionSecretSet: boolean;
  demo: boolean;
  dbError: string;
};

type Commit = (recipe: (state: ShopState) => ShopState) => void;

type ShopApi = {
  mode: "demo" | "database";
  env: ShopEnv;
  state: ShopState;
  error: string;
  today: string;
  resetDemo: () => void;
  saveSettings: (patch: Partial<Settings>) => void;
  addCustomer: (customer: Customer) => void;
  addEquipment: (equipment: Equipment) => void;
  logLead: (input: Parameters<typeof logLead>[1]) => void;
  setJobEquipment: (jobId: string, equipmentIds: string[], equipment: Equipment | null) => void;
  startQuote: (input: Parameters<typeof startQuote>[1]) => void;
  updateJob: (jobId: string, patch: Parameters<typeof updateJob>[2]) => void;
  addPartToJob: (jobId: string, partId: string, qty: number) => void;
  removeJobPart: (jobId: string, lineId: string) => void;
  convertToInvoice: (jobId: string) => void;
  reopenQuote: (jobId: string) => void;
  markPaid: (jobId: string, method: PaymentMethod) => void;
  setJobStage: (jobId: string, stage: Stage) => void;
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
    addCustomer: (customer: Customer) => commit((state) => addCustomer(state, customer)),
    addEquipment: (equipment: Equipment) => commit((state) => addEquipment(state, equipment)),
    logLead: (input: Parameters<typeof logLead>[1]) => commit((state) => logLead(state, input)),
    setJobEquipment: (jobId: string, equipmentIds: string[], equipment: Equipment | null) =>
      commit((state) => setJobEquipment(state, jobId, equipmentIds, equipment)),
    startQuote: (input: Parameters<typeof startQuote>[1]) => commit((state) => startQuote(state, input)),
    updateJob: (jobId: string, patch: Parameters<typeof updateJob>[2]) => commit((state) => updateJob(state, jobId, patch)),
    addPartToJob: (jobId: string, partId: string, qty: number) => commit((state) => addPartToJob(state, jobId, partId, qty)),
    removeJobPart: (jobId: string, lineId: string) => commit((state) => removeJobPart(state, jobId, lineId)),
    convertToInvoice: (jobId: string) => commit((state) => convertToInvoice(state, jobId, today)),
    reopenQuote: (jobId: string) => commit((state) => reopenQuote(state, jobId)),
    markPaid: (jobId: string, method: PaymentMethod) => commit((state) => markPaid(state, jobId, method, today)),
    setJobStage: (jobId: string, stage: Stage) => commit((state) => setJobStage(state, jobId, stage, today)),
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

function createDemoStore(seed: ShopState) {
  const pristine = structuredClone(seed);
  let current: ShopState | null = null;
  const listeners = new Set<() => void>();

  function read(): ShopState {
    if (current) return current;
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (isShopState(parsed)) {
            current = parsed;
            return current;
          }
        }
      } catch {
        current = pristine;
        return current;
      }
    }
    current = pristine;
    return current;
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getServer() {
      return pristine;
    },
    getClient() {
      return read();
    },
    update(recipe: (state: ShopState) => ShopState) {
      current = recipe(read());
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
      listeners.forEach((listener) => listener());
    },
    reset() {
      current = structuredClone(pristine);
      window.localStorage.removeItem(STORAGE_KEY);
      listeners.forEach((listener) => listener());
    },
  };
}

function DemoShop({
  initial,
  env,
  children,
}: {
  initial: ShopState;
  env: ShopEnv;
  children: React.ReactNode;
}) {
  const store = useMemo(() => createDemoStore(initial), [initial]);
  const state = useSyncExternalStore(store.subscribe, store.getClient, store.getServer);
  const api = useApi(state, store.update, {
    mode: "demo",
    env,
    error: "",
    resetDemo: store.reset,
  });
  return <ShopContext.Provider value={api}>{children}</ShopContext.Provider>;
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

  const api = useApi(state, commit, { mode: "database", env, error, resetDemo: () => undefined });
  return <ShopContext.Provider value={api}>{children}</ShopContext.Provider>;
}

export function ShopProvider({
  mode,
  initial,
  env,
  children,
}: {
  mode: "demo" | "database";
  initial: ShopState;
  env: ShopEnv;
  children: React.ReactNode;
}) {
  if (mode === "database") return <DatabaseShop initial={initial} env={env}>{children}</DatabaseShop>;
  return <DemoShop initial={initial} env={env}>{children}</DemoShop>;
}
