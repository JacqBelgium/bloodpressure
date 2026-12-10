import { readFile } from "node:fs/promises";
import path from "node:path";
import Link from "next/link";
import { headers } from "next/headers";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { detectLangFromAcceptHeader, parseLang, type Lang } from "@/lib/lang";
import { DISCLAIMER_ANCHOR, type LegalDocument } from "@/lib/legal";

export type LegalSearchParams = Promise<{ lang?: string | string[] | undefined }>;

export async function resolveLegalLang(searchParams: LegalSearchParams): Promise<Lang> {
  const { lang } = await searchParams;
  const headersList = await headers();
  return parseLang(lang) ?? detectLangFromAcceptHeader(headersList.get("accept-language"));
}

const copy: Record<Lang, { back: string; otherLanguage: string }> = {
  nl: { back: "Terug naar de startpagina", otherLanguage: "English" },
  en: { back: "Back to the homepage", otherLanguage: "Nederlands" },
};

const linkClass = "font-medium text-teal-700 underline hover:text-teal-800";

export async function LegalPage({ document, lang }: { document: LegalDocument; lang: Lang }) {
  const content = await readFile(
    path.join(process.cwd(), "content", "legal", `${document}.${lang}.md`),
    "utf8",
  );
  const t = copy[lang];
  const otherLang: Lang = lang === "nl" ? "en" : "nl";

  return (
    <main lang={lang} className="flex-1 bg-teal-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <nav className="flex flex-wrap items-center justify-between gap-3 text-base">
          <Link href={`/?lang=${lang}`} className={linkClass}>
            ← {t.back}
          </Link>
          <Link href={`/${document}?lang=${otherLang}`} lang={otherLang} className={linkClass}>
            {t.otherLanguage}
          </Link>
        </nav>

        <article className="mt-6 break-words rounded-2xl bg-white p-6 text-base leading-relaxed text-slate-700 shadow-sm ring-1 ring-teal-100 sm:p-8">
          <Markdown
            skipHtml
            remarkPlugins={[remarkGfm]}
            components={{
              h1: ({ children }) => (
                <h1 className="text-3xl font-semibold text-slate-800">{children}</h1>
              ),
              h2: ({ children }) => (
                <h2
                  id={/disclaimer/i.test(String(children)) ? DISCLAIMER_ANCHOR : undefined}
                  className="mt-8 scroll-mt-6 text-xl font-semibold text-slate-800"
                >
                  {children}
                </h2>
              ),
              p: ({ children }) => <p className="mt-3">{children}</p>,
              ul: ({ children }) => <ul className="mt-3 list-disc space-y-2 pl-6">{children}</ul>,
              a: ({ href = "", children }) =>
                href.startsWith("/") ? (
                  <Link href={`${href}?lang=${lang}`} className={linkClass}>
                    {children}
                  </Link>
                ) : (
                  <a href={href} className={linkClass}>
                    {children}
                  </a>
                ),
            }}
          >
            {content}
          </Markdown>
        </article>
      </div>
    </main>
  );
}
