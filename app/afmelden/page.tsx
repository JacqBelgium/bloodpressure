import type { Metadata } from "next";
import { headers } from "next/headers";
import { UnsubscribeForm } from "@/components/UnsubscribeForm";
import { detectLangFromAcceptHeader, parseLang, type Lang } from "@/lib/lang";
import { verifyUnsubscribeParams } from "@/lib/unsubscribe";

type UnsubscribeSearchParams = Promise<{
  e?: string | string[] | undefined;
  t?: string | string[] | undefined;
  lang?: string | string[] | undefined;
}>;

async function resolveLang(searchParams: UnsubscribeSearchParams): Promise<Lang> {
  const { lang } = await searchParams;
  const headersList = await headers();
  return parseLang(lang) ?? detectLangFromAcceptHeader(headersList.get("accept-language"));
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: UnsubscribeSearchParams;
}): Promise<Metadata> {
  const lang = await resolveLang(searchParams);
  return {
    title: lang === "nl" ? "Afmelden — StaticIso" : "Unsubscribe — StaticIso",
    robots: { index: false },
    // The link contains a personal token: do not pass it on to other sites.
    referrer: "same-origin",
  };
}

// Opening this page changes nothing (mail scanners follow links too); only the
// button in the form, which sends a POST, unsubscribes the user.
export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: UnsubscribeSearchParams;
}) {
  const { e, t } = await searchParams;
  const lang = await resolveLang(searchParams);
  const valid = verifyUnsubscribeParams(e, t) !== null;

  return (
    <main
      lang={lang}
      className="flex flex-1 items-center justify-center bg-teal-50 px-4 py-12"
    >
      <UnsubscribeForm
        lang={lang}
        e={valid ? String(e) : ""}
        t={valid ? String(t) : ""}
        initialState={valid ? "confirm" : "invalid"}
      />
    </main>
  );
}
