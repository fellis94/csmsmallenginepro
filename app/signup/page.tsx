import { signUpAction } from "@/lib/auth/actions";
import { currentUser } from "@/lib/auth/server";
import { inputClass } from "@/components/shop-ui";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await currentUser()) redirect("/today");
  const params = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <form action={signUpAction} className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <p className="text-sm text-emerald-400">Shop</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Create your shop</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">A new account starts with an empty shop. Rates and hours are yours to set.</p>
        {params.error ? <p className="mt-4 text-sm text-red-300">{params.error}</p> : null}
        <label className="mt-5 block text-sm text-zinc-300">
          Name
          <input className={`${inputClass} mt-1`} name="name" autoComplete="name" />
        </label>
        <label className="mt-4 block text-sm text-zinc-300">
          Email
          <input className={`${inputClass} mt-1`} type="email" name="email" autoComplete="email" required />
        </label>
        <label className="mt-4 block text-sm text-zinc-300">
          Password
          <input className={`${inputClass} mt-1`} type="password" name="password" autoComplete="new-password" minLength={8} required />
        </label>
        <button type="submit" className="mt-5 w-full rounded-2xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">
          Create account
        </button>
        <p className="mt-4 text-sm text-zinc-400">
          <Link href="/login" className="text-emerald-400">Already have an account</Link>
        </p>
      </form>
    </div>
  );
}
