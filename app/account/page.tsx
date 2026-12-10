import { redirect } from "next/navigation";
import { AccountForm } from "@/components/AccountForm";
import { AccountOverview } from "@/components/AccountOverview";
import { createClient } from "@/lib/supabase/server";
import { safeErrorInfo } from "@/lib/mask-email";

export default async function AccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("voornaam, taal_voorkeur, stem_voorkeur, mail_actief")
    .eq("email", user.email)
    .maybeSingle();

  if (profileError) {
    console.error("[account] Supabase profile lookup on 'users' failed:", safeErrorInfo(profileError));
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-teal-50 px-4 py-12">
      <div className="flex w-full max-w-md flex-col gap-6">
        <AccountForm
          email={user.email ?? ""}
          voornaam={profile?.voornaam ?? ""}
          taalVoorkeur={profile?.taal_voorkeur === "en" ? "en" : "nl"}
          stemVoorkeur={profile?.stem_voorkeur === "man" ? "man" : "vrouw"}
        />
        <AccountOverview
          lang={profile?.taal_voorkeur === "en" ? "en" : "nl"}
          mailActief={profile?.mail_actief !== false}
        />
      </div>
    </main>
  );
}
