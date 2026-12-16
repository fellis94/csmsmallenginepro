import { authConfigError, getAuth } from "@/lib/auth/server";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = pathname === "/" || pathname === "/login" || pathname === "/signup" || pathname.startsWith("/forgot-password") || pathname.startsWith("/reset-password") || pathname.startsWith("/api/auth");
  if (authConfigError()) {
    if (isPublic) return NextResponse.next();
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return getAuth().middleware({
    loginUrl: "/login",
    publicRoutes: ["/", "/login", "/signup", "/forgot-password", "/reset-password"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
