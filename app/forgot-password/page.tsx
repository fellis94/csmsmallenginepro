import { requestResetAction } from "@/lib/auth/actions";
import { inputClass } from "@/components/shop-ui";
import Link from "next/link";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const params = await searchParams;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") || headerList.get("host") || "";
  const proto = headerList.get("x-forwarded-proto") || "https";
  const redirectTo = `${proto}://${host}/reset-password`;
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <form action={requestResetAction} className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <h1 className="text-3xl font-bold tracking-tight text-white">Reset password</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Neon Auth emails a link that expires in one hour.</p>
        {params.sent ? <p className="mt-4 text-sm text-emerald-300">If that email has an account, a reset link is on its way.</p> : null}
        {params.error ? <p className="mt-4 text-sm text-red-300">{params.error}</p> : null}
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <label className="mt-5 block text-sm text-zinc-300">
          Email
          <input className={`${inputClass} mt-1`} type="email" name="email" required />
        </label>
        <button type="submit" className="mt-5 w-full rounded-2xl bg-emerald-600 py-3 font-semibold text-white">Send reset link</button>
        <p className="mt-4 text-sm"><Link href="/login" className="text-emerald-400">Back to sign in</Link></p>
      </form>
    </div>
  );
}
