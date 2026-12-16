export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { ensureShopDatabase } = await import("@/lib/store");
    await ensureShopDatabase();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Database setup failed";
    console.error(`Shop database setup will retry on the next request. ${message.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgres://[redacted]")}`);
  }
}
