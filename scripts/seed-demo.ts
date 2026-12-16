import { createSeed } from "../lib/seed";
import { databaseUrl, migrate, saveShopForUser } from "../lib/store";

async function main() {
  if (process.env.SEED_DEMO !== "1") {
    throw new Error("Refusing to load demo data. Set SEED_DEMO=1.");
  }
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("Refusing to load demo data into production.");
  }
  const userId = process.env.SEED_DEMO_USER_ID?.trim();
  const email = process.env.SEED_DEMO_EMAIL?.trim();
  if (!userId || !email) throw new Error("Set SEED_DEMO_USER_ID and SEED_DEMO_EMAIL for an existing preview account.");
  if (!databaseUrl()) throw new Error("DATABASE_URL is not set.");
  await migrate();
  await saveShopForUser({ id: userId, email }, createSeed());
  console.log("Demo shop saved for that user only.");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "seed failed";
  console.error(message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]"));
  process.exit(1);
});
