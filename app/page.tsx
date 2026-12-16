import Link from "next/link";
import { Package, Search, Users } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-8">
      <div className="w-full max-w-lg text-center">
        <div className="mb-8 flex justify-center">
          <Package className="h-20 w-20 text-emerald-500" />
        </div>
        <p className="text-sm font-medium uppercase tracking-[0.2em] text-emerald-400">Smithville / Kearney, MO</p>
        <h1 className="mt-3 text-4xl font-bold tracking-tighter text-white md:text-5xl">Crafted Steel Mechanics</h1>
        <p className="mt-4 text-xl text-zinc-400">Parts Search • Quotes • Payments • CRM</p>
        <p className="mt-3 text-sm leading-6 text-zinc-500">
          Mobile small-engine and motorsports service. 9 AM–5 PM, Monday through Saturday. No shop drop-off.
        </p>
        <div className="mt-10 flex flex-col gap-4">
          <Link
            href="/search"
            className="inline-flex items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-8 py-5 text-xl font-semibold text-white shadow-lg shadow-emerald-900/50 transition-all hover:bg-emerald-700 active:scale-95"
          >
            <Search className="h-6 w-6" />
            Start Parts Search
          </Link>
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-8 py-5 text-xl font-semibold text-white shadow-lg shadow-emerald-900/50 transition-all hover:bg-emerald-700 active:scale-95"
          >
            <Users className="h-6 w-6" />
            Create a shop
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-8 py-5 text-xl font-semibold text-white shadow-lg shadow-emerald-900/50 transition-all hover:bg-emerald-700 active:scale-95"
          >
            <Users className="h-6 w-6" />
            Sign in
          </Link>
        </div>
        <p className="mt-10 text-sm text-zinc-500">Crafted Steel Mechanics Small Engine & Motorsports LLC</p>
      </div>
    </div>
  );
}
