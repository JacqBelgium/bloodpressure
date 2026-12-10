import type { Metadata } from "next";
import { LegalPage, resolveLegalLang, type LegalSearchParams } from "@/components/LegalPage";
import { legalTitles } from "@/lib/legal";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: LegalSearchParams;
}): Promise<Metadata> {
  const lang = await resolveLegalLang(searchParams);
  return { title: `${legalTitles[lang].privacy} — StaticIso` };
}

export default async function PrivacyPage({ searchParams }: { searchParams: LegalSearchParams }) {
  return <LegalPage document="privacy" lang={await resolveLegalLang(searchParams)} />;
}
