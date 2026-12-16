import { authConfigError, getAuth } from "@/lib/auth/server";
import { NextResponse } from "next/server";

function unavailable() {
  const message = authConfigError() || "Neon Auth is not configured.";
  return NextResponse.json({ error: message }, { status: 503 });
}

async function dispatch(request: Request, context: { params: Promise<{ path: string[] }> }) {
  if (authConfigError()) return unavailable();
  const handlers = getAuth().handler();
  const method = request.method as "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  const handler = handlers[method];
  if (!handler) return NextResponse.json({ error: "Method not allowed." }, { status: 405 });
  return handler(request, context);
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const PATCH = dispatch;
export const DELETE = dispatch;
