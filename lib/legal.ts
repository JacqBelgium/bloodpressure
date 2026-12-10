import type { Lang } from "@/lib/lang";

/** Version of the Privacy Policy and Terms of Service that users agree to; stored in users.consent_version. */
export const LEGAL_VERSION = "2026-12-10";

/** id of the heading containing "disclaimer" on /terms, the same in both languages. */
export const DISCLAIMER_ANCHOR = "disclaimer";

export type LegalDocument = "privacy" | "terms";

export const legalTitles: Record<Lang, Record<LegalDocument, string>> = {
  nl: { privacy: "Privacyverklaring", terms: "Algemene voorwaarden" },
  en: { privacy: "Privacy Policy", terms: "Terms of Service" },
};
