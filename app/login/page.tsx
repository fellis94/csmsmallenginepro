import { signInAction } from "@/lib/auth/actions";
import { authConfigError, currentUser } from "@/lib/auth/server";
import { inputClass } from "@/components/shop-ui";
import Link from "next/link";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const problem = authConfigError();
  if (problem) {
    return (
      <main className="min-h-screen bg-zinc-950 px-6 py-16 text-zinc-200">
        <h1 className="text-2xl font-semibold text-white">Auth is not configured</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-400">{problem}</p>
      </main>
    );
  }
  if (await currentUser()) redirect("/today");
  const params = await searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6">
      <form action={signInAction} className="w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8">
        <p className="text-sm text-emerald-400">Shop</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">Sign in</h1>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Each account has its own shop. Email and password are handled by Neon Auth.</p>
        {params.error ? <p className="mt-4 text-sm text-red-300">{params.error}</p> : null}
        <label className="mt-5 block text-sm text-zinc-300">
          Email
          <input className={`${inputClass} mt-1`} type="email" name="email" autoComplete="email" required />
        </label>
        <label className="mt-4 block text-sm text-zinc-300">
          Password
          <input className={`${inputClass} mt-1`} type="password" name="password" autoComplete="current-password" required />
        </label>
        <button type="submit" className="mt-5 w-full rounded-2xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700">
          Sign in
        </button>
        <p className="mt-4 text-sm text-zinc-400">
          <Link href="/forgot-password" className="text-emerald-400">Forgot password</Link>
          <span> · </span>
          <Link href="/signup" className="text-emerald-400">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
