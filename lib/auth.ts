export const SESSION_COOKIE = "csm_session";

const DEMO_PASSWORD = "demo-shop";
const DEMO_SECRET = "csm-demo-session-not-for-real-customers";
const MAX_AGE_MS = 1000 * 60 * 60 * 24 * 30;

export type AuthConfig =
  | { ok: true; password: string; secret: string; demo: boolean }
  | { ok: false; error: string };

function envValue(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

export function isProductionDeployment(): boolean {
  return envValue("VERCEL_ENV") === "production";
}

export function authConfig(): AuthConfig {
  const password = envValue("CRM_PASSWORD");
  const secret = envValue("CRM_SESSION_SECRET");
  if (password) {
    if (!secret) {
      return {
        ok: false,
        error: "CRM_PASSWORD is set, but CRM_SESSION_SECRET is missing. Add both environment variables before signing in.",
      };
    }
    return { ok: true, password, secret, demo: false };
  }
  if (isProductionDeployment()) {
    return {
      ok: false,
      error: "Production sign-in is locked until CRM_PASSWORD is set in the Vercel project. The demo password does not work on production.",
    };
  }
  return { ok: true, password: DEMO_PASSWORD, secret: secret || DEMO_SECRET, demo: true };
}

export function safeEqual(leftValue: string, rightValue: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(leftValue);
  const right = encoder.encode(rightValue);
  const length = Math.max(left.length, right.length);
  let diff = left.length === right.length ? 0 : 1;
  for (let index = 0; index < length; index += 1) {
    diff |= (left[index] ?? 0) ^ (right[index] ?? 0);
  }
  return diff === 0;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/g, "");
}

function base64UrlToString(value: string): string {
  const padding = value.length % 4 === 0 ? "" : "=".repeat(4 - (value.length % 4));
  const binary = atob(value.replaceAll("-", "+").replaceAll("_", "/") + padding);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function sign(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(data));
  return bytesToBase64Url(new Uint8Array(signature));
}

export async function signSession(secret: string): Promise<string> {
  const payload = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify({ sub: "owner", exp: Date.now() + MAX_AGE_MS })),
  );
  return `${payload}.${await sign(secret, payload)}`;
}

export async function verifySession(token: string | undefined): Promise<boolean> {
  const config = authConfig();
  if (!config.ok || !token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = await sign(config.secret, payload);
  if (!safeEqual(signature, expected)) return false;
  try {
    const data = JSON.parse(base64UrlToString(payload)) as { sub?: string; exp?: number };
    return data.sub === "owner" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE_MS / 1000,
};
