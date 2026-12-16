"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShopProvider, useShop, type ShopEnv } from "@/components/shop-provider";
import { cn } from "@/lib/utils";
import type { ShopState } from "@/lib/types";

const groups = [
  {
    label: "Work",
    items: [
      ["/today", "Today"],
      ["/pipeline", "Pipeline"],
      ["/quotes", "Quotes"],
      ["/invoices", "Invoices"],
    ],
  },
  { label: "Money", items: [["/financials", "Financials"]] },
  {
    label: "Parts",
    items: [
      ["/search", "Parts"],
      ["/orders", "Orders"],
      ["/inventory", "Inventory"],
      ["/vendors", "Vendors"],
    ],
  },
  {
    label: "Shop",
    items: [
      ["/customers", "Customers"],
      ["/equipment", "Equipment"],
      ["/flips", "Flips"],
      ["/settings", "Settings"],
    ],
  },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { state } = useShop();
  const drafts = state.purchaseOrders.filter((order) => order.status === "draft").length;
  return (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">{group.label}</p>
          <div className="space-y-0.5">
            {group.items.map(([href, label]) => {
              const active = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-2 py-1.5 text-sm",
                    active ? "bg-emerald-600 text-white" : "text-zinc-300 hover:bg-zinc-900",
                  )}
                >
                  <span>{label}</span>
                  {href === "/orders" && drafts > 0 ? (
                    <span className={cn("rounded-full px-1.5 text-[10px]", active ? "bg-emerald-800" : "bg-zinc-800 text-emerald-300")}>
                      {drafts}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const { env, mode, error } = useShop();
  const pathname = usePathname();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      <div className="md:grid md:grid-cols-[220px_1fr]">
        <aside className="sticky top-0 hidden h-screen flex-col overflow-y-auto border-r border-zinc-800 px-3 py-5 md:flex">
          <Link href="/today" className="mb-6 block px-2">
            <p className="text-sm font-semibold leading-tight">Crafted Steel</p>
            <p className="text-xs text-emerald-400">Shop</p>
            <p className="mt-1 text-[11px] leading-4 text-zinc-500">Mobile · Mon–Sat 9–5</p>
          </Link>
          <NavLinks />
          <button type="button" onClick={logout} className="mt-auto px-2 pt-6 text-left text-sm text-zinc-500 hover:text-white">
            Sign out
          </button>
        </aside>
        <div className="min-w-0">
          <div className="flex gap-2 overflow-x-auto border-b border-zinc-800 px-3 py-2 md:hidden">
            {groups.flatMap((group) => group.items).map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-sm",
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
          <div className="mx-auto max-w-6xl px-4 py-6 md:px-8">
            {env.dbError ? (
              <p className="mb-4 rounded-2xl border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-200">
                DATABASE_URL is set, but the database could not be reached ({env.dbError}). Showing sample data that will not be saved.
              </p>
            ) : mode === "demo" ? (
              <p className="mb-4 rounded-2xl border border-amber-900/70 bg-amber-950/30 px-4 py-3 text-sm text-amber-100">
                Sample shop. Every customer, price, and order is fake. Changes stay in this browser until DATABASE_URL is set.
              </p>
            ) : (
              <p className="mb-4 rounded-2xl border border-emerald-900 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200">
                Saved in Postgres. A reload keeps what you changed.
              </p>
            )}
            {error ? <p className="mb-4 rounded-2xl border border-red-900 bg-red-950/40 px-4 py-3 text-sm text-red-200">{error}</p> : null}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ShopShell({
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
  return (
    <ShopProvider mode={mode} initial={initial} env={env}>
      <Frame>{children}</Frame>
    </ShopProvider>
  );
}
