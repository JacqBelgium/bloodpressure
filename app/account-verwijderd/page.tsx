import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { detectLangFromAcceptHeader, parseLang, type Lang } from "@/lib/lang";

type DeletedSearchParams = Promise<{ lang?: string | string[] | undefined }>;

const copy: Record<Lang, { heading: string; body: string; home: string }> = {
  nl: {
    heading: "Je account is verwijderd",
    body: "Je account en je gegevens zijn gewist. Je ontvangt geen e-mails meer van ons.",
    home: "Naar de startpagina",
  },
  en: {
    heading: "Your account has been deleted",
    body: "Your account and your data have been erased. You will not receive any more emails from us.",
    home: "Go to the homepage",
  },
};

async function resolveLang(searchParams: DeletedSearchParams): Promise<Lang> {
  const { lang } = await searchParams;
  const headersList = await headers();
  return parseLang(lang) ?? detectLangFromAcceptHeader(headersList.get("accept-language"));
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: DeletedSearchParams;
}): Promise<Metadata> {
  const lang = await resolveLang(searchParams);
  return { title: `${copy[lang].heading} — StaticIso`, robots: { index: false } };
}

export default async function AccountDeletedPage({
  searchParams,
}: {
  searchParams: DeletedSearchParams;
}) {
  const lang = await resolveLang(searchParams);
  const t = copy[lang];

  return (
    <main lang={lang} className="flex flex-1 items-center justify-center bg-teal-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-teal-100 sm:p-10">
        <h1 className="text-2xl font-semibold text-slate-800">{t.heading}</h1>
        <p className="mt-3 text-lg text-slate-600">{t.body}</p>
        <Link
          href={`/?lang=${lang}`}
          className="mt-6 inline-block rounded-xl bg-teal-600 px-4 py-3 text-lg font-semibold text-white transition-colors hover:bg-teal-700"
        >
          {t.home}
        </Link>
      </div>
    </main>
  );
}
