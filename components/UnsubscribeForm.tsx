"use client";

import { useActionState } from "react";
import { setMailPreference, type UnsubscribeState } from "@/app/afmelden/actions";
import type { Lang } from "@/lib/lang";

const copy: Record<Lang, Record<string, string>> = {
  nl: {
    confirmHeading: "Afmelden voor de weekmail",
    confirmBody: "Wil je de wekelijkse e-mail met de oefening van de week niet meer ontvangen?",
    confirmButton: "Ja, meld me af",
    unsubscribedHeading: "Je bent afgemeld",
    unsubscribedBody: "Je ontvangt geen weekmail meer. Je account blijft bestaan.",
    unsubscribedButton: "Toch weer aanmelden",
    resubscribedHeading: "Je bent weer aangemeld",
    resubscribedBody: "Je ontvangt de weekmail weer.",
    invalidHeading: "Deze link is niet geldig",
    errorHeading: "Er ging iets mis",
    errorBody: "Open de link in je e-mail opnieuw en probeer het nog een keer.",
    pending: "Bezig...",
  },
  en: {
    confirmHeading: "Unsubscribe from the weekly email",
    confirmBody: "Would you like to stop receiving the weekly email with the exercise of the week?",
    confirmButton: "Yes, unsubscribe me",
    unsubscribedHeading: "You have been unsubscribed",
    unsubscribedBody: "You will no longer receive the weekly email. Your account remains active.",
    unsubscribedButton: "Subscribe again",
    resubscribedHeading: "You are subscribed again",
    resubscribedBody: "You will receive the weekly email again.",
    invalidHeading: "This link is not valid",
    errorHeading: "Something went wrong",
    errorBody: "Open the link in your email again and give it another try.",
    pending: "Please wait...",
  },
};

export function UnsubscribeForm({
  lang,
  e,
  t: token,
  initialState,
}: {
  lang: Lang;
  e: string;
  t: string;
  initialState: UnsubscribeState;
}) {
  const [state, formAction, isPending] = useActionState(setMailPreference, initialState);
  const t = copy[lang];
  const body = t[`${state}Body`];
  const button = t[`${state}Button`];

  return (
    <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-teal-100 sm:p-10">
      <div role="status">
        <h1 className="text-2xl font-semibold text-slate-800">{t[`${state}Heading`]}</h1>
        {body && <p className="mt-3 text-lg text-slate-600">{body}</p>}
      </div>

      {button && (
        <form action={formAction} className="mt-6">
          <input type="hidden" name="e" value={e} />
          <input type="hidden" name="t" value={token} />
          <input
            type="hidden"
            name="intent"
            value={state === "unsubscribed" ? "resubscribe" : "unsubscribe"}
          />
          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-xl bg-teal-600 px-4 py-3 text-lg font-semibold text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-teal-300"
          >
            {isPending ? t.pending : button}
          </button>
        </form>
      )}
    </div>
  );
}
