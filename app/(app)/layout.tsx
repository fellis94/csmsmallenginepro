import { ShopShell } from "@/components/shop-shell";
import { authConfig } from "@/lib/auth";
import { createSeed } from "@/lib/seed";
import { readSession } from "@/lib/session";
import { databaseUrl, loadShop } from "@/lib/store";
import type { ShopState } from "@/lib/types";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  if (!(await readSession())) redirect("/login");

  let mode: "demo" | "database" = "demo";
  let initial: ShopState = createSeed();
  let dbError = "";
  if (databaseUrl()) {
    try {
      initial = await loadShop();
      mode = "database";
    } catch (error) {
      dbError = (error instanceof Error ? error.message : "The database could not be reached.").replace(
        /postgres(?:ql)?:\/\/\S+/gi,
        "postgres://[redacted]",
      );
    }
  }

  const config = authConfig();
  return (
    <ShopShell
      mode={mode}
      initial={initial}
      env={{
        database: mode === "database",
        passwordSet: Boolean(process.env.CRM_PASSWORD),
        sessionSecretSet: Boolean(process.env.CRM_SESSION_SECRET),
        demo: config.ok ? config.demo : false,
        dbError,
      }}
    >
      {children}
    </ShopShell>
  );
}
