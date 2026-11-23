import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { parseLang } from "@/lib/lang";

// Landing route for token-hash sign-in links, used by:
// - the weekly email, which carries the hashed token from
//   admin.generateLink() (type=magiclink) instead of Supabase's own
//   action_link: that link returns the session in the URL fragment
//   (implicit flow), which neither /auth/callback (expects ?code=) nor the
//   PKCE browser client can use;
// - the Supabase email templates for signing in (Magic Link) and
//   registering (Confirm signup), which link here with
//   ?token_hash={{ .TokenHash }}&type=...
// Verifying the token here sets the session cookies server-side, so the
// link works in any browser.
const ALLOWED_TYPES = ["magiclink", "email", "signup"] as const satisfies readonly EmailOtpType[];
type AllowedType = (typeof ALLOWED_TYPES)[number];

function parseType(value: string | null): AllowedType | null {
  return ALLOWED_TYPES.find((t) => t === value) ?? null;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = parseType(searchParams.get("type"));
  const lang = parseLang(searchParams.get("lang"));

  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });

    if (!error) {
      return NextResponse.redirect(`${origin}/`);
    }

    console.error("[auth/confirm] verifyOtp failed:", {
      type,
      message: error.message,
      status: error.status,
      name: error.name,
    });
  }

  const loginParams = new URLSearchParams({ error: "link_expired" });
  if (lang) loginParams.set("lang", lang);
  return NextResponse.redirect(`${origin}/login?${loginParams}`);
}
