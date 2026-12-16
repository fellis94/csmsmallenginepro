import { ShopShell } from "@/components/shop-shell";
import { currentUser } from "@/lib/auth/server";
import { isCraftedSteelOwner } from "@/lib/forrest";
import { databaseUrl, loadShopForUser } from "@/lib/store";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  if (!databaseUrl()) {
    return (
      <main className="min-h-screen bg-zinc-950 px-6 py-16 text-zinc-200">
        <h1 className="text-2xl font-semibold text-white">Database required</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">
          Set DATABASE_URL to the Neon Postgres connection string. The app does not keep a shared sample shop in the browser.
        </p>
      </main>
    );
  }
  const user = await currentUser();
  if (!user) redirect("/login");
  let initial;
  let message = "";
  try {
    initial = await loadShopForUser(user);
  } catch (error) {
    message = (error instanceof Error ? error.message : "The database could not be reached.").replace(
      /postgres(?:ql)?:\/\/\S+/gi,
      "postgres://[redacted]",
    );
  }
  if (!initial) {
    return (
      <main className="min-h-screen bg-zinc-950 px-6 py-16 text-zinc-200">
        <h1 className="text-2xl font-semibold text-white">Database error</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-red-300">{message}</p>
      </main>
    );
  }
    return (
      <ShopShell initial={initial} env={{ email: user.email, canImportSuppliers: isCraftedSteelOwner(user.email) }}>
        {children}
      </ShopShell>
    );
}
