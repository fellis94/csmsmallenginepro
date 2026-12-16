import { createNeonAuth } from "@neon/auth/next/server";

function cookieSecret(): string {
  return process.env.NEON_AUTH_COOKIE_SECRET?.trim() || process.env.CRM_SESSION_SECRET?.trim() || "";
}

export function authConfigError(): string | null {
  if (!process.env.NEON_AUTH_BASE_URL?.trim()) return "NEON_AUTH_BASE_URL is not set.";
  if (cookieSecret().length < 32) {
    return "Set NEON_AUTH_COOKIE_SECRET to a random string of at least 32 characters. CRM_SESSION_SECRET is used only if that is missing and long enough.";
  }
  return null;
}

type Auth = ReturnType<typeof createNeonAuth>;

let instance: Auth | null = null;

export function getAuth(): Auth {
  const problem = authConfigError();
  if (problem) throw new Error(problem);
  if (!instance) {
    instance = createNeonAuth({
      baseUrl: process.env.NEON_AUTH_BASE_URL!.trim(),
      cookies: { secret: cookieSecret() },
    });
  }
  return instance;
}

export async function currentUser(): Promise<{ id: string; email: string; name: string } | null> {
  if (authConfigError()) return null;
  const { data } = await getAuth().getSession();
  const user = data?.user;
  if (!user?.id || !user.email) return null;
  return { id: user.id, email: user.email, name: user.name || "" };
}
