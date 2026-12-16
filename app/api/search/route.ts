import { currentUser } from "@/lib/auth/server";
import { loadShopForUser } from "@/lib/store";
import { searchCatalog } from "@/lib/vendors";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { query?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query : "";
  try {
    const state = await loadShopForUser(user);
    const results = await searchCatalog(state.parts, query);
    return NextResponse.json({
      results,
      total: results.length,
      query,
      source: "shop-price-book",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Search failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
