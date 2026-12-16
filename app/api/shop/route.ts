import { isShopState } from "@/lib/guard";
import { readSession } from "@/lib/session";
import { databaseUrl, loadShop, saveShop } from "@/lib/store";
import { NextResponse } from "next/server";

export async function GET() {
  if (!(await readSession())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  try {
    const state = await loadShop();
    return NextResponse.json({ mode: databaseUrl() ? "database" : "demo", state });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database error";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await readSession())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!databaseUrl()) return NextResponse.json({ error: "No database is configured." }, { status: 400 });
  const body: unknown = await request.json().catch(() => null);
  if (!isShopState(body)) return NextResponse.json({ error: "That shop record is not valid." }, { status: 400 });
  try {
    await saveShop(body);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save.";
    return NextResponse.json({ error: message }, { status: 503 });
  }
}
