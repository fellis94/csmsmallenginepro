"use client";

import { useEffect, useRef, useState } from "react";
import { exactPriceHits } from "@/lib/price-match";

export type PriceHit = {
  partNumber: string;
  description: string;
  dealerCost: number;
  listPrice: number;
  sellPrice: number;
  vendorId: string;
  exact?: boolean;
  oemFromDescription?: boolean;
  matchedOem?: { brand: string; number: string }[];
};

export type PartDraft = {
  partNumber: string;
  description: string;
  price: string;
  cost: string;
  vendorName: string;
  qty: string;
  note: string;
  matches: PriceHit[];
  refGroups: { brand: string; numbers: string[] }[];
};

const emptyDraft = (): PartDraft => ({
  partNumber: "",
  description: "",
  price: "",
  cost: "",
  vendorName: "",
  qty: "1",
  note: "",
  matches: [],
  refGroups: [],
});

export async function searchPriceBook(query: string): Promise<PriceHit[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const response = await fetch(`/api/shop/price-book?q=${encodeURIComponent(trimmed)}`);
  if (!response.ok) return [];
  const body = (await response.json().catch(() => null)) as { matches?: PriceHit[] } | null;
  return body?.matches ?? [];
}

async function loadGroups(partNumber: string): Promise<{ brand: string; numbers: string[] }[]> {
  const response = await fetch(`/api/shop/price-book?detail=${encodeURIComponent(partNumber)}`);
  if (!response.ok) return [];
  const body = (await response.json().catch(() => null)) as { crossRefs?: { brand: string; numbers: string[] }[] } | null;
  return body?.crossRefs ?? [];
}

export function usePartSuggest(vendors: { id: string; name: string }[]) {
  const [draft, setDraft] = useState<PartDraft>(emptyDraft);
  const partRef = useRef("");
  const priceTouched = useRef(false);
  const request = useRef(0);
  const timer = useRef(0);

  useEffect(() => () => {
    request.current += 1;
    window.clearTimeout(timer.current);
  }, []);

  function noteFor(hit: PriceHit, groups: { brand: string; numbers: string[] }[]): string {
    const matched = (hit.matchedOem ?? []).map((item) => `${item.brand} ${item.number}`.trim()).filter(Boolean);
    const listed = matched.length ? matched : groups.flatMap((group) => group.numbers.map((number) => `${group.brand} ${number}`.trim()));
    if (hit.oemFromDescription) return "OEM # from description, may be incomplete.";
    if (listed.length) return `OEM ${listed.join(", ")}`;
    return "Price from the price book.";
  }

  async function applyHit(hit: PriceHit, typed: string) {
    const vendor = vendors.find((item) => item.id === hit.vendorId);
    const groups = await loadGroups(hit.partNumber);
    if (partRef.current.trim() !== typed.trim() && partRef.current !== hit.partNumber) return;
    partRef.current = hit.partNumber;
    setDraft((current) => ({
      ...current,
      partNumber: hit.partNumber,
      description: hit.description || current.description,
      price: priceTouched.current ? current.price : String(hit.sellPrice),
      cost: current.cost || String(hit.dealerCost),
      vendorName: current.vendorName || vendor?.name || "",
      qty: current.qty || "1",
      note: noteFor(hit, groups),
      matches: [],
      refGroups: groups,
    }));
  }

  async function lookup(value: string) {
    const id = ++request.current;
    const trimmed = value.trim();
    if (!trimmed) {
      setDraft((current) => ({ ...current, matches: [], note: "", refGroups: [] }));
      return;
    }
    const hits = await searchPriceBook(trimmed);
    if (id !== request.current) return;
    const exact = exactPriceHits(hits, trimmed);
    if (exact.length === 1) {
      await applyHit(exact[0], trimmed);
      return;
    }
    setDraft((current) => ({
      ...current,
      matches: hits.slice(0, 8),
      note: "",
      refGroups: hits.length ? current.refGroups : [],
    }));
  }

  function setPartNumber(value: string) {
    priceTouched.current = false;
    partRef.current = value;
    setDraft((current) => ({ ...current, partNumber: value }));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void lookup(value), 250);
  }

  return {
    draft,
    setPartNumber,
    lookupNow: (value: string) => lookup(value),
    choose: (hit: PriceHit) => applyHit(hit, draft.partNumber),
    setDescription: (value: string) => setDraft((current) => ({ ...current, description: value })),
    setPrice: (value: string) => {
      priceTouched.current = true;
      setDraft((current) => ({ ...current, price: value }));
    },
    setCost: (value: string) => setDraft((current) => ({ ...current, cost: value })),
    setVendorName: (value: string) => setDraft((current) => ({ ...current, vendorName: value })),
    setQty: (value: string) => setDraft((current) => ({ ...current, qty: value || "1" })),
    reset: () => {
      priceTouched.current = false;
      partRef.current = "";
      request.current += 1;
      window.clearTimeout(timer.current);
      setDraft(emptyDraft());
    },
  };
}
