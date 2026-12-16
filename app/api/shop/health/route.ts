import { currentUser } from "@/lib/auth/server";
import { countSampleRows, databaseUrl } from "@/lib/store";
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const url = databaseUrl();
  if (!url) return NextResponse.json({ error: "DATABASE_URL is not set." }, { status: 503 });
  const sql = neon(url);
  const shops = await sql`SELECT COUNT(*)::int AS n FROM shops`;
  const mine = await sql`SELECT COUNT(*)::int AS n FROM shop_members WHERE user_id = ${user.id}`;
  return NextResponse.json({
    sampleRows: await countSampleRows(sql),
    shops: Number((shops[0] as { n?: number | string }).n ?? 0),
    memberships: Number((mine[0] as { n?: number | string }).n ?? 0),
  });
}
