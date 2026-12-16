import { currentUser } from "@/lib/auth/server";
import { importCrossRefBatch, type CrossRefInput } from "@/lib/price-book";
import { NextResponse } from "next/server";

export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { vendorId?: string; vendorName?: string; rows?: CrossRefInput[] } | null;
  if (!body || !Array.isArray(body.rows)) return NextResponse.json({ error: "Send a batch of rows." }, { status: 400 });
  try {
    const result = await importCrossRefBatch(user, { vendorId: body.vendorId, vendorName: body.vendorName, rows: body.rows });
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not import that batch.";
    const status = message.includes("at most") || message.includes("Choose a vendor") ? 400 : 503;
    return NextResponse.json({ error: message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]") }, { status });
  }
}
