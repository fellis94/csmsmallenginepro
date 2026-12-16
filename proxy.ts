import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/auth/")) return NextResponse.next();

  const signedIn = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (pathname.startsWith("/api/")) {
    if (!signedIn) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    return NextResponse.next();
  }
  if (pathname === "/") return NextResponse.next();
  if (pathname === "/login") {
    if (signedIn) return NextResponse.redirect(new URL("/today", request.url));
    return NextResponse.next();
  }
  if (!signedIn) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
