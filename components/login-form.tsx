"use client";

import { useState } from "react";
import { inputClass } from "@/components/shop-ui";

export function LoginForm({ demo, setupError, nextPath }: { demo: boolean; setupError: string; nextPath: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(setupError);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not sign in.");
      return;
    }
    window.location.href = nextPath;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <p className="text-sm text-emerald-400">Crafted Steel Mechanics</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Shop sign-in</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">One owner login. Customer records stay behind this page.</p>
        {demo ? (
          <p className="mt-4 rounded-2xl border border-amber-900/70 bg-amber-950/40 px-3 py-2 text-sm text-amber-100">
            Demo mode. Password is <span className="font-semibold">demo-shop</span>. Set CRM_PASSWORD in Vercel to replace it. The data inside is sample data.
          </p>
        ) : null}
        {error ? <p className="mt-4 text-sm text-red-300">{error}</p> : null}
        <label className="mt-5 block text-sm">
          <span className="mb-1 block text-xs text-zinc-400">Password</span>
          <input className={inputClass} type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
        </label>
        <button type="submit" disabled={pending || Boolean(setupError)} className="mt-5 w-full rounded-2xl bg-emerald-600 py-3 font-semibold hover:bg-emerald-700 disabled:opacity-50">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
