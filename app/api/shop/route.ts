import { currentUser } from "@/lib/auth/server";
import { isShopState } from "@/lib/guard";
import { loadShopForUser, saveShopForUser } from "@/lib/store";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const state = await loadShopForUser(user);
    return NextResponse.json({ state });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database error";
    return NextResponse.json({ error: message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]") }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  if (!isShopState(body)) return NextResponse.json({ error: "That shop record is not valid." }, { status: 400 });
  try {
    await saveShopForUser(user, body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save.";
    return NextResponse.json({ error: message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]") }, { status: 503 });
  }
}
