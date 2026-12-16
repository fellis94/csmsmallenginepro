import { neon } from "@neondatabase/serverless";
import { emptyShop } from "../lib/empty-shop";
import { countSampleRows, databaseUrl, loadShopForUser, migrate, saveShopForUser } from "../lib/store";

const userA = { id: "isolation-user-a", email: "a@isolation.test" };
const userB = { id: "isolation-user-b", email: "b@isolation.test" };

async function cleanup(url: string) {
  const sql = neon(url);
  await sql`DELETE FROM shops WHERE id IN (
    SELECT shop_id FROM shop_members WHERE user_id IN (${userA.id}, ${userB.id})
  )`;
}

async function main() {
  const url = databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set.");
  await migrate();
  await cleanup(url);
  try {
    const shopA = emptyShop();
    shopA.customers = [
      { id: "iso-cust-a", name: "Only Shop A", phone: "", email: "", address: "", notes: "", sample: false },
    ];
    await saveShopForUser(userA, shopA);
    const seenByA = await loadShopForUser(userA);
    const seenByB = await loadShopForUser(userB);
    if (!seenByA.customers.some((customer) => customer.name === "Only Shop A")) {
      throw new Error("Shop A could not read its own customer.");
    }
    if (seenByB.customers.some((customer) => customer.name === "Only Shop A")) {
      throw new Error("Shop B can see Shop A's customer.");
    }
    if (seenByB.vendors.length > 0) throw new Error("A new shop was given another shop's vendors.");
    const sampleRows = await countSampleRows();
    if (sampleRows !== 0) throw new Error(`Sample rows are still in the database: ${sampleRows}`);
    console.log("isolation ok");
  } finally {
    await cleanup(url);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "isolation failed";
  console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]"));
  process.exit(1);
});
