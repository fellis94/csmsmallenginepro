import { currentUser } from "@/lib/auth/server";
import { lookupPriceBook } from "@/lib/price-book";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const query = new URL(request.url).searchParams.get("q") ?? "";
  try {
    const result = await lookupPriceBook(user, query);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not read the price book.";
    return NextResponse.json({ error: message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]") }, { status: 503 });
  }
}
