"use client";

import { useState, useTransition, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import { deleteAccount, setWeeklyEmail } from "@/app/account/actions";
import type { Lang } from "@/lib/lang";

const CONTACT_EMAIL = "info@staticiso.eu";

const copy = {
  nl: {
    weeklyEmail: "Weekmail ontvangen",
    weeklyEmailOn: "Je ontvangt elke week een e-mail met de oefening van de week.",
    weeklyEmailOff: "Je ontvangt geen weekmail.",
    weeklyEmailError: "De wijziging is niet opgeslagen. Probeer het opnieuw.",
    deleteHeading: "Account en gegevens verwijderen",
    deleteIntro: "Als je je account verwijdert, wissen we definitief:",
    deleteItems: [
      "je account en je gegevens: voornaam, e-mailadres, taal, stem en je akkoord met de voorwaarden;",
      "de lijst van weekmails die we je hebben gestuurd;",
      "je vragen aan de helpdesk en de antwoorden daarop, als je die stelde terwijl je was ingelogd.",
    ],
    deleteOutro: "Dit kan niet ongedaan worden gemaakt.",
    deleteButton: "Verwijder mijn account",
    word: "VERWIJDER",
    confirmLabel: "Typ VERWIJDER om te bevestigen",
    confirmButton: "Definitief verwijderen",
    cancel: "Annuleren",
    pending: "Bezig...",
    deleteError: "Het verwijderen is niet helemaal gelukt. Probeer het opnieuw, of mail naar",
  },
  en: {
    weeklyEmail: "Receive the weekly email",
    weeklyEmailOn: "You receive an email every week with the exercise of the week.",
    weeklyEmailOff: "You do not receive the weekly email.",
    weeklyEmailError: "The change was not saved. Please try again.",
    deleteHeading: "Delete account and data",
    deleteIntro: "If you delete your account, we permanently erase:",
    deleteItems: [
      "your account and your data: first name, email address, language, voice and your agreement to the terms;",
      "the list of weekly emails we sent you;",
      "your questions to the help desk and the answers, if you asked them while logged in.",
    ],
    deleteOutro: "This cannot be undone.",
    deleteButton: "Delete my account",
    word: "DELETE",
    confirmLabel: "Type DELETE to confirm",
    confirmButton: "Delete permanently",
    cancel: "Cancel",
    pending: "Please wait...",
    deleteError: "Deleting your account did not fully succeed. Please try again, or email",
  },
};

export function AccountOverview({
  lang,
  mailActief: initialMailActief,
}: {
  lang: Lang;
  mailActief: boolean;
}) {
  const t = copy[lang];
  const [mailActief, setMailActief] = useState(initialMailActief);
  const [mailError, setMailError] = useState(false);
  const [isSavingMail, startSavingMail] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [typedWord, setTypedWord] = useState("");
  const [deleteError, setDeleteError] = useState(false);
  const [isDeleting, startDeleting] = useTransition();

  function toggleMail() {
    const next = !mailActief;
    setMailError(false);
    startSavingMail(async () => {
      const result = await setWeeklyEmail(next).catch(() => null);
      if (result?.status === "ok") setMailActief(next);
      else setMailError(true);
    });
  }

  function handleDelete(e: FormEvent) {
    e.preventDefault();
    if (typedWord !== t.word) return;
    setDeleteError(false);
    startDeleting(async () => {
      // On success the action redirects to /account-verwijderd and returns nothing.
      try {
        const result = await deleteAccount(typedWord);
        if (result?.status === "error") setDeleteError(true);
      } catch (err) {
        unstable_rethrow(err); // lets the redirect through
        setDeleteError(true);
      }
    });
  }

  return (
    <div lang={lang} className="w-full max-w-md space-y-6">
      <div className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-teal-100 sm:p-10">
        <div className="flex items-center justify-between gap-4">
          <span id="weekly-email-label" className="text-lg font-medium text-slate-700">
            {t.weeklyEmail}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={mailActief}
            aria-labelledby="weekly-email-label"
            disabled={isSavingMail}
            onClick={toggleMail}
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
              mailActief ? "bg-teal-600" : "bg-slate-400"
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition-transform ${
                mailActief ? "translate-x-6" : ""
              }`}
            />
          </button>
        </div>
        <p role="status" className="mt-2 text-base text-slate-600">
          {mailActief ? t.weeklyEmailOn : t.weeklyEmailOff}
        </p>
        {mailError && (
          <p role="alert" className="mt-2 text-base font-medium text-red-600">
            {t.weeklyEmailError}
          </p>
        )}
      </div>

      <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-red-200 sm:p-10">
        <h2 className="text-xl font-semibold text-slate-800">{t.deleteHeading}</h2>
        <p className="mt-3 text-base text-slate-700">{t.deleteIntro}</p>
        <ul className="mt-2 list-disc space-y-1 pl-6 text-base text-slate-700">
          {t.deleteItems.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="mt-3 text-base font-medium text-slate-800">{t.deleteOutro}</p>

        {!confirming ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-6 w-full rounded-xl border border-red-600 px-4 py-3 text-lg font-semibold text-red-700 transition-colors hover:bg-red-50"
          >
            {t.deleteButton}
          </button>
        ) : (
          <form onSubmit={handleDelete} className="mt-6 space-y-4">
            <div>
              <label htmlFor="confirm-delete" className="block text-lg font-medium text-slate-700">
                {t.confirmLabel}
              </label>
              <input
                id="confirm-delete"
                type="text"
                autoFocus
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={typedWord}
                onChange={(e) => setTypedWord(e.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-lg text-slate-800 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200"
              />
            </div>

            {deleteError && (
              <p role="alert" className="text-base font-medium text-red-600">
                {t.deleteError}{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            )}

            <button
              type="submit"
              disabled={isDeleting || typedWord !== t.word}
              className="w-full rounded-xl bg-red-600 px-4 py-3 text-lg font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-red-300"
            >
              {isDeleting ? t.pending : t.confirmButton}
            </button>
            <button
              type="button"
              disabled={isDeleting}
              onClick={() => {
                setConfirming(false);
                setTypedWord("");
                setDeleteError(false);
              }}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-lg font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              {t.cancel}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
