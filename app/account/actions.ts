"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { maskEmail, safeErrorInfo } from "@/lib/mask-email";

export type UpdateAccountInput = {
  voornaam: string;
  taalVoorkeur: "nl" | "en";
  stemVoorkeur: "vrouw" | "man";
};

export type UpdateAccountResult = { status: "ok" } | { status: "error"; message: string };

export async function updateAccount(input: UpdateAccountInput): Promise<UpdateAccountResult> {
  const voornaam = input.voornaam.trim();

  if (!voornaam) {
    return { status: "error", message: "missing_voornaam" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { status: "error", message: "not_authenticated" };
  }

  // Uses the secret key for the same reason registration does: the
  // users-table write policies aren't set up for a plain authenticated
  // update, so the user's own row is looked up server-side via their
  // verified session email and updated with the admin client.
  const admin = createAdminClient();
  const { error } = await admin
    .from("users")
    .update({
      voornaam,
      taal_voorkeur: input.taalVoorkeur,
      stem_voorkeur: input.stemVoorkeur,
    })
    .eq("email", user.email);

  if (error) {
    console.error("[updateAccount] Supabase update on 'users' failed:", safeErrorInfo(error));
    return { status: "error", message: error.message };
  }

  // The header (root layout) and home page both read voornaam/taal_voorkeur
  // server-side; without this, a plain <Link> navigation could reuse the
  // router's cached, now-stale layout instead of refetching it.
  revalidatePath("/", "layout");

  return { status: "ok" };
}

/** Turns the weekly email on or off for the signed-in user. */
export async function setWeeklyEmail(active: boolean): Promise<UpdateAccountResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return { status: "error", message: "not_authenticated" };
  }
  if (typeof active !== "boolean") {
    return { status: "error", message: "invalid_value" };
  }

  const { data, error } = await createAdminClient()
    .from("users")
    .update({
      mail_actief: active,
      mail_afgemeld_at: active ? null : new Date().toISOString(),
    })
    .eq("email", user.email)
    .select("email");

  if (error) {
    console.error("[setWeeklyEmail] Supabase update on 'users' failed:", safeErrorInfo(error));
    return { status: "error", message: "update_failed" };
  }
  if (data.length === 0) {
    return { status: "error", message: "no_profile" };
  }

  return { status: "ok" };
}

const SUPPORT_LOG_BATCH = 200;

/**
 * Deletes the help desk questions of one address. support_log has no foreign key to a user;
 * user_email is the only link and its case may differ. ILIKE treats some characters as
 * wildcards ("_" is common in addresses), so it only preselects: rows are deleted by id,
 * after an exact comparison in lower case.
 */
async function deleteSupportLog(admin: ReturnType<typeof createAdminClient>, email: string) {
  const pattern = email.replace(/[\\%_]/g, "\\$&");

  for (;;) {
    const { data, error } = await admin
      .from("support_log")
      .select("id, user_email")
      .ilike("user_email", pattern)
      .limit(SUPPORT_LOG_BATCH);
    if (error) return error;

    const ids = data.filter((row) => row.user_email?.toLowerCase() === email).map((row) => row.id);
    if (ids.length === 0) return null;

    const { error: deleteError, count } = await admin
      .from("support_log")
      .delete({ count: "exact" })
      .in("id", ids);
    if (deleteError) return deleteError;
    // Never loop forever on rows that cannot be deleted.
    if (!count) return new Error("support_log rows were not deleted");
  }
}

export type DeleteAccountResult = { status: "error"; message: "confirmation" | "failed" };

/**
 * Permanently deletes the account of the signed-in user. Who that is comes from the session
 * only; the client sends nothing but the typed confirmation word.
 *
 * The auth user goes last: when an earlier step fails, the user is still signed in and can
 * try again. Every step is harmless when its rows are already gone.
 */
export async function deleteAccount(confirmation: string): Promise<DeleteAccountResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    redirect("/login");
  }

  if (confirmation !== "VERWIJDER" && confirmation !== "DELETE") {
    return { status: "error", message: "confirmation" };
  }

  const admin = createAdminClient();
  const email = user.email.toLowerCase();

  const steps: { name: string; run: () => PromiseLike<unknown> }[] = [
    {
      name: "weekly_send_log",
      run: async () => (await admin.from("weekly_send_log").delete().eq("user_email", email)).error,
    },
    { name: "support_log", run: () => deleteSupportLog(admin, email) },
    { name: "users", run: async () => (await admin.from("users").delete().eq("email", email)).error },
    { name: "auth_user", run: async () => (await admin.auth.admin.deleteUser(user.id)).error },
  ];

  for (const step of steps) {
    let error: unknown;
    try {
      error = await step.run();
    } catch (err) {
      error = err;
    }
    if (error) {
      console.error(`[deleteAccount] Step '${step.name}' failed for ${maskEmail(email)}:`, safeErrorInfo(error));
      return { status: "error", message: "failed" };
    }
  }

  // The account no longer exists, so a failing sign-out must not stop the confirmation:
  // the session cookies are removed here in any case.
  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) {
    console.error("[deleteAccount] signOut failed:", safeErrorInfo(signOutError));
  }
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (name.startsWith("sb-")) cookieStore.delete(name);
  }

  revalidatePath("/", "layout");
  redirect(`/account-verwijderd?lang=${confirmation === "DELETE" ? "en" : "nl"}`);
}
