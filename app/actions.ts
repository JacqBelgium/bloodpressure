"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeErrorInfo } from "@/lib/mask-email";

export async function signOutAction() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    console.error("[signOut] Supabase signOut failed:", safeErrorInfo(error));
  }

  redirect("/");
}
