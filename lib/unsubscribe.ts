import { createHmac, timingSafeEqual } from "node:crypto";
import type { Lang } from "@/lib/lang";

// Server-only: unsubscribe links that work without signing in.
//
// The token is an HMAC keyed with CRON_SECRET, so no extra environment variable
// is needed. Note: when CRON_SECRET is replaced, unsubscribe links in emails
// that were already sent stop working.

function hmac(email: string): Buffer | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`unsubscribe:${email.toLowerCase()}`).digest();
}

export function createUnsubscribeToken(email: string): string {
  const digest = hmac(email);
  if (!digest) throw new Error("CRON_SECRET is not set");
  return digest.toString("base64url");
}

export function buildUnsubscribeUrl(siteUrl: string, email: string, lang: Lang): string {
  const params = new URLSearchParams({
    e: Buffer.from(email, "utf8").toString("base64url"),
    t: createUnsubscribeToken(email),
    lang,
  });
  return `${siteUrl}/afmelden?${params}`;
}

/** Returns the email address from the link parameters, or null when the token does not match. */
export function verifyUnsubscribeParams(e: unknown, t: unknown): string | null {
  if (typeof e !== "string" || typeof t !== "string" || !e || !t) return null;

  const email = Buffer.from(e, "base64url").toString("utf8");
  const expected = hmac(email);
  const given = Buffer.from(t, "base64url");

  if (!expected || given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return email;
}
