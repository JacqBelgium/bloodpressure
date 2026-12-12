"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { parseLang, type Lang } from "@/lib/lang";
import { legalTitles } from "@/lib/legal";

// Pages that follow ?lang= and the browser, even for a signed-in user.
// All other pages use the language from the user's profile.
const URL_LANG_PATHS = ["/login", "/register", "/privacy", "/terms", "/afmelden", "/account-verwijderd"];

const CONTACT_EMAIL = "info@staticiso.eu";
const contactLabel: Record<Lang, string> = { nl: "Contact", en: "Contact" };

export function FooterLinks({
  profileLang,
  browserLang,
}: {
  profileLang: Lang | null;
  browserLang: Lang;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlLang = parseLang(searchParams.get("lang")) ?? browserLang;
  const lang = URL_LANG_PATHS.includes(pathname) ? urlLang : (profileLang ?? urlLang);
  const t = legalTitles[lang];
  const linkClass = "text-slate-600 underline hover:text-teal-700";

  return (
    // Privacy and terms open in a new tab, so that a running audio session is
    // not interrupted. The mailto link opens the mail client and stays put.
    <nav
      lang={lang}
      className="mx-auto flex max-w-2xl flex-wrap justify-center gap-x-6 gap-y-2 text-base"
    >
      <Link
        href={`/privacy?lang=${lang}`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        {t.privacy}
      </Link>
      <Link
        href={`/terms?lang=${lang}`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        {t.terms}
      </Link>
      <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
        {contactLabel[lang]}
      </a>
    </nav>
  );
}
