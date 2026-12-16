"use client";

import { signOutAction } from "@/lib/auth/actions";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ShopProvider, useShop, type ShopEnv } from "@/components/shop-provider";
import { searchShop } from "@/lib/desk-search";
import { cn } from "@/lib/utils";
import type { ShopState } from "@/lib/types";

const nav = [
  ["/today", "Today"],
  ["/pipeline", "Jobs"],
  ["/customers", "Customers"],
  ["/equipment", "Machines"],
  ["/invoices", "Money owed"],
  ["/inventory", "Inventory"],
  ["/orders", "Vendor orders"],
  ["/financials", "Financials"],
  ["/vendors", "Vendors"],
  ["/flips", "Flips"],
  ["/settings", "Settings"],
];

function NavLinks() {
  const pathname = usePathname();
  const { state } = useShop();
  const drafts = state.purchaseOrders.filter((order) => order.status === "draft").length;
  return (
    <div className="space-y-0.5">
      {nav.map(([href, label]) => {
        const active = pathname === href || (href !== "/today" && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center justify-between rounded-xl px-3 py-2 text-sm",
              active ? "bg-emerald-600 text-white" : "text-zinc-300 hover:bg-zinc-900",
            )}
          >
            <span>{label}</span>
            {href === "/orders" && drafts > 0 ? (
              <span className={cn("rounded-full px-1.5 text-[10px]", active ? "bg-emerald-800" : "bg-zinc-800 text-emerald-300")}>{drafts}</span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}

function GlobalSearch() {
  const shop = useShop();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const hits = useMemo(() => searchShop(shop.state, query), [shop.state, query]);
  return (
    <div className="relative min-w-0 flex-1">
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Customer, phone, serial, model, job #, part #"
        className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm outline-none focus:border-emerald-500"
      />
      {hits.length > 0 ? (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 shadow-xl">
          {hits.map((hit) => (
            <li key={`${hit.href}-${hit.title}`}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left hover:bg-zinc-800"
                onClick={() => {
                  setQuery("");
                  router.push(hit.href);
                }}
              >
                <span className="text-sm">{hit.title}</span>
                <span className="ml-2 text-xs text-zinc-500">{hit.detail}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { state, error } = useShop();
  const pathname = usePathname();

  async function logout() {
    await signOutAction();
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="lg:grid lg:grid-cols-[240px_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto border-r border-zinc-800 px-3 py-5 lg:flex">
          <Link href="/today" className="mb-6 block px-2">
            <p className="text-sm font-semibold leading-tight">{state.settings.shopName || "Your shop"}</p>
            <p className="text-xs text-emerald-400">Shop</p>
            <p className="mt-1 text-[11px] leading-4 text-zinc-500">{state.settings.hoursLabel || "Set hours in Settings"}</p>
          </Link>
          <NavLinks />
          <button type="button" onClick={logout} className="mt-auto px-2 pt-6 text-left text-sm text-zinc-500 hover:text-white">
            Sign out
          </button>
        </aside>
        <div className="min-w-0">
          <div className="flex gap-2 overflow-x-auto border-b border-zinc-800 px-3 py-2 lg:hidden">
            {nav.map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "shrink-0 rounded-full px-3 py-2 text-sm",
                  pathname === href || pathname.startsWith(`${href}/`) ? "bg-emerald-600 text-white" : "bg-zinc-900 text-zinc-300",
                )}
              >
                {label}
              </Link>
            ))}
            <button type="button" onClick={logout} className="shrink-0 rounded-full bg-zinc-900 px-3 py-1 text-sm text-zinc-400">
              Sign out
            </button>
          </div>
          <div className="hidden items-center gap-3 border-b border-zinc-800 px-6 py-3 lg:flex">
            <GlobalSearch />
            <Link href="/new-job" className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold">
              New job
            </Link>
          </div>
          <div className="mx-auto max-w-6xl px-4 py-4 lg:max-w-none lg:px-6">
            <p className="mb-3 text-xs text-zinc-500 lg:hidden">Saved for this account.</p>
            {error ? <p className="mb-4 rounded-2xl border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</p> : null}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShopShell({
  initial,
  env,
  children,
}: {
  initial: ShopState;
  env: ShopEnv;
  children: React.ReactNode;
}) {
  return (
    <ShopProvider initial={initial} env={env}>
      <Frame>{children}</Frame>
    </ShopProvider>
  );
}
