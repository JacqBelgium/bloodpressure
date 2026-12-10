"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { verifyUnsubscribeParams } from "@/lib/unsubscribe";

export type UnsubscribeState = "confirm" | "unsubscribed" | "resubscribed" | "invalid" | "error";

/** Form fields: e and t from the link, and intent ("unsubscribe" or "resubscribe"). */
export async function setMailPreference(
  _previous: UnsubscribeState,
  formData: FormData,
): Promise<UnsubscribeState> {
  // Never trust that the page already checked the token: anyone can send this POST.
  const email = verifyUnsubscribeParams(formData.get("e"), formData.get("t"));
  const intent = formData.get("intent");
  if (!email || (intent !== "unsubscribe" && intent !== "resubscribe")) return "invalid";

  const active = intent === "resubscribe";
  const { data, error } = await createAdminClient()
    .from("users")
    .update({
      mail_actief: active,
      mail_afgemeld_at: active ? null : new Date().toISOString(),
    })
    .eq("email", email)
    .select("email");

  if (error) {
    console.error("[afmelden] Supabase update on 'users' failed:", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });
    return "error";
  }

  // Valid token, but the account has been deleted in the meantime.
  if (data.length === 0) return "invalid";

  return active ? "resubscribed" : "unsubscribed";
}
