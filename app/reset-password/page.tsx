import { resetPasswordAction } from "@/lib/auth/actions";
import { inputClass } from "@/components/shop-ui";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const params = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <form action={resetPasswordAction} className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Choose a new password</h1>
        {params.error ? <p className="mt-4 text-sm text-red-300">{params.error}</p> : null}
        <input type="hidden" name="token" value={params.token || ""} />
        <label className="mt-5 block text-sm text-zinc-300">
          New password
          <input className={`${inputClass} mt-1`} type="password" name="password" minLength={8} required />
        </label>
        <button type="submit" className="mt-5 w-full rounded-2xl bg-emerald-600 py-3 font-semibold text-white">Save password</button>
        <p className="mt-4 text-sm"><Link href="/forgot-password" className="text-emerald-400">Request a new link</Link></p>
      </form>
    </div>
  );
}
