import { readSession } from "@/lib/session";
import { createSeed } from "@/lib/seed";
import { databaseUrl, loadShop } from "@/lib/store";
import { searchCatalog } from "@/lib/vendors";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (!(await readSession())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { query?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query : "";
  try {
    const state = databaseUrl() ? await loadShop() : createSeed();
    const results = await searchCatalog(state.parts, query);
    return NextResponse.json({
      results,
      total: results.length,
      query,
      source: "sample-price-file",
      note: "Sample prices. Rotary is a pluggable adapter; the live dealer API is not connected.",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
