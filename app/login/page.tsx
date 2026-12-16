import { LoginForm } from "@/components/login-form";
import { authConfig } from "@/lib/auth";
import { readSession } from "@/lib/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) return "/today";
  return value;
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await readSession()) redirect("/today");
  const params = await searchParams;
  const config = authConfig();
  return (
    <LoginForm
      demo={config.ok && config.demo}
      setupError={config.ok ? "" : config.error}
      nextPath={safeNext(params.next)}
    />
  );
}
