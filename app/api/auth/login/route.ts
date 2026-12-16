import { SESSION_COOKIE, authConfig, safeEqual, sessionCookieOptions, signSession } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const config = authConfig();
  if (!config.ok) return NextResponse.json({ error: config.error }, { status: 500 });
  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!safeEqual(password, config.password)) {
    return NextResponse.json({ error: "Wrong password." }, { status: 401 });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await signSession(config.secret), sessionCookieOptions);
  return response;
}
