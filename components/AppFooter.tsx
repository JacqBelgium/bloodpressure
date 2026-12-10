import { Suspense } from "react";
import { headers } from "next/headers";
import { FooterLinks } from "@/components/FooterLinks";
import { createClient } from "@/lib/supabase/server";
import { detectLangFromAcceptHeader, type Lang } from "@/lib/lang";

export async function AppFooter() {
  const headersList = await headers();
  const browserLang = detectLangFromAcceptHeader(headersList.get("accept-language"));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profileLang: Lang | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("users")
      .select("taal_voorkeur")
      .eq("email", user.email)
      .maybeSingle();
    profileLang = profile?.taal_voorkeur === "en" ? "en" : "nl";
  }

  return (
    // Extra bottom padding keeps the links clear of the floating support button.
    <footer className="border-t border-teal-100 bg-white px-4 pb-24 pt-6 sm:px-6">
      <Suspense>
        <FooterLinks profileLang={profileLang} browserLang={browserLang} />
      </Suspense>
    </footer>
  );
}
