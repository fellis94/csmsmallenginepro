import { currentUser } from "@/lib/auth/server";
import { applyCraftedSteelVendors, isCraftedSteelOwner } from "@/lib/crafted-steel-vendors";
import { loadShopForUser, saveShopForUser } from "@/lib/store";
import { NextResponse } from "next/server";

export async function POST() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!isCraftedSteelOwner(user.email)) {
    return NextResponse.json({ error: "That supplier list belongs to Crafted Steel." }, { status: 403 });
  }
  const state = await loadShopForUser(user);
  await saveShopForUser(user, applyCraftedSteelVendors(state));
  return NextResponse.json({ ok: true });
}
