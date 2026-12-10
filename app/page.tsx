import type { Metadata } from "next";
import { headers } from "next/headers";
import { FileText } from "lucide-react";
import { RegisterForm } from "@/components/RegisterForm";
import { createClient } from "@/lib/supabase/server";
import { detectLangFromAcceptHeader, parseLang, type Lang } from "@/lib/lang";
import { DISCLAIMER_ANCHOR } from "@/lib/legal";
import { formatWeekRange, getIsoWeekNumber, getIsoWeekRange } from "@/lib/date";
import { SessionPlayer } from "@/components/SessionPlayer";
import type { SessionAudioFragment, SessionExercise, SessionVoice } from "@/lib/session-plan";

type Exercise = {
  id: string;
  nummer: number;
  titel_nl: string;
  titel_en: string;
  beginpositie_nl: string | null;
  beginpositie_en: string | null;
  beweging_nl: string | null;
  beweging_en: string | null;
  type: string | null;
  duur: string | number | null;
  reeksen: string | number | null;
  intensiteit: string | number | null;
  rust: string | number | null;
  sets_structure: string | null;
  detail_nl: string | null;
  detail_en: string | null;
  foto_url: string | null;
  foto_url_eind: string | null;
  video_url: string | null;
  audio_url_nl: string | null;
  audio_url_en: string | null;
  bron: string | null;
};

const copy: Record<Lang, Record<string, string>> = {
  nl: {
    payoff:
      "Bloeddrukverlaging ondersteund door statische, isometrische oefeningen.",
    intro:
      "Heeft u een verhoogde bloeddruk en zoekt u een veilige, effectieve manier om deze te verlagen of te stabiliseren? Zonder zware cardiotraining of ingewikkelde schema's? Ontdek de stille kracht van StaticIso. Recent medisch onderzoek toont aan dat het statisch aanspannen van uw spieren – zoals bij een eenvoudige muurzit of handknijpoefening – uw bloedvaten helpt te ontspannen en te verwijden. Met slechts enkele minuten per dag traint u uw bloeddruk effectief omlaag. De meest efficiënte methode voor uw cardiovasculaire gezondheid. Gewoon vanuit huis.",
    disclaimer:
      "Deze oefeningen zijn een aanvulling op — niet een vervanging van — voorgeschreven medicatie. Volg altijd de adviezen van je behandelende arts of specialist.",
    exerciseIntro: "Uw oefening voor week",
    adminExerciseLabel: "oefening",
    welcome: "Hallo",
    startPosition: "Beginpositie",
    movement: "Uitvoering",
    details: "Details",
    type: "Type",
    duration: "Duur",
    sets: "Reeksen",
    intensity: "Intensiteit",
    rest: "Rust",
    setsStructure: "Opbouw",
    photo: "Foto",
    video: "Video",
    audio: "Audio",
    startPositionAlt: "beginpositie",
    endPositionAlt: "eindpositie",
    photoPlaceholder: "Foto volgt binnenkort.",
    videoPlaceholder: "Video volgt binnenkort.",
    audioPlaceholder: "Audio volgt binnenkort.",
    source: "Bron",
    noExercise: "Er is op dit moment geen oefening beschikbaar.",
    exerciseLoadError:
      "Er ging iets mis bij het laden van de oefening, probeer het later opnieuw.",
    medicalDisclaimer:
      "Voer deze isometrische oefening uit op eigen risico, blijf rustig doorademen en raadpleeg bij klachten of hoge bloeddruk eerst een arts. Lees onze volledige",
  },
  en: {
    payoff:
      "Blood pressure reduction supported by static isometric exercises.",
    intro:
      "Do you have high blood pressure and are you looking for a safe, effective way to lower or stabilize it? Without intense cardio training or complicated schedules? Discover the quiet power of StaticIso. Recent medical research shows that statically contracting your muscles — such as during a simple wall sit or handgrip exercise — helps relax and widen your blood vessels. In just a few minutes a day, you can effectively train your blood pressure down. The most efficient method for your cardiovascular health. Right from home.",
    disclaimer:
      "These exercises are a complement to — not a replacement for — prescribed medication. Always follow the advice of your treating doctor or specialist.",
    exerciseIntro: "Your exercise for week",
    adminExerciseLabel: "exercise",
    welcome: "Hello",
    startPosition: "Starting position",
    movement: "Execution",
    details: "Details",
    type: "Type",
    duration: "Duration",
    sets: "Sets",
    intensity: "Intensity",
    rest: "Rest",
    setsStructure: "Structure",
    photo: "Photo",
    video: "Video",
    audio: "Audio",
    startPositionAlt: "starting position",
    endPositionAlt: "end position",
    photoPlaceholder: "Photo coming soon.",
    videoPlaceholder: "Video coming soon.",
    audioPlaceholder: "Audio coming soon.",
    source: "Source",
    noExercise: "No exercise is available right now.",
    exerciseLoadError:
      "Something went wrong loading the exercise, please try again later.",
    medicalDisclaimer:
      "Perform this isometric exercise at your own risk, keep breathing calmly, and consult a doctor first if you have any complaints or high blood pressure. Read our full",
  },
};

const EXERCISE_COLUMNS =
  "id, nummer, titel_nl, titel_en, beginpositie_nl, beginpositie_en, beweging_nl, beweging_en, type, duur, reeksen, intensiteit, rust, sets_structure, detail_nl, detail_en, foto_url, foto_url_eind, video_url, audio_url_nl, audio_url_en, bron";
const MIN_EXERCISE_NUMBER = 1;
const MAX_EXERCISE_NUMBER = 20;

function parseExerciseNumber(value: string | string[] | undefined): number | null {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= MIN_EXERCISE_NUMBER && parsed <= MAX_EXERCISE_NUMBER ? parsed : null;
}

const META_ANALYSIS_URL = "https://pmc.ncbi.nlm.nih.gov/articles/PMC12989405/";
const EXERCISE_COMPARISON_URL = "https://pubmed.ncbi.nlm.nih.gov/37491419/";

type HomeSearchParams = {
  lang?: string | string[] | undefined;
  test?: string | string[] | undefined;
  oefening?: string | string[] | undefined;
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}): Promise<Metadata> {
  const query = await searchParams;
  const headersList = await headers();
  const lang =
    parseLang(query.lang) ??
    detectLangFromAcceptHeader(headersList.get("accept-language"));

  return {
    title:
      lang === "nl"
        ? "StaticIso — Isometrische oefeningen voor bloeddruk"
        : "StaticIso — Isometric exercises for blood pressure",
  };
}

function StudyBadge({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-2 rounded-full bg-teal-100 px-4 py-2 text-sm font-medium text-teal-800 transition-colors hover:bg-teal-200"
    >
      <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </a>
  );
}

function MediaPlaceholder({ label }: { label: string }) {
  return (
    <div className="flex h-40 items-center justify-center rounded-xl border-2 border-dashed border-teal-200 bg-teal-50/50 text-center text-base text-slate-500">
      {label}
    </div>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<HomeSearchParams>;
}) {
  const query = await searchParams;
  const headersList = await headers();
  const pageLang =
    parseLang(query.lang) ??
    detectLangFromAcceptHeader(headersList.get("accept-language"));
  const testRequested = query.test === "1";

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    return (
      <main className="flex flex-1 items-center justify-center bg-teal-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-teal-100 sm:p-10">
          <h1 className="text-2xl font-semibold text-slate-800">
            Supabase is nog niet ingesteld
          </h1>
          <p className="mt-3 text-lg text-slate-600">
            Vul de Supabase-gegevens in <code>.env.local</code> aan om deze
            pagina te gebruiken.
          </p>
        </div>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const t = copy[pageLang];
    return (
      <main className="flex-1 bg-teal-50 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <p className="text-xl font-semibold text-teal-800 sm:text-2xl">
            {t.payoff}
          </p>
          <p className="mt-3 text-base leading-relaxed text-slate-600 sm:text-lg">
            {t.intro}
          </p>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            {pageLang === "nl" ? (
              <>
                <span className="font-bold">Wetenschappelijk onderzoek bevestigt dit effect:</span>{" "}
                een meta-analyse van 40 klinische studies toont een gemiddelde bloeddrukdaling van
                6,6 mmHg aan, en een grootschalige analyse van 270 onderzoeken wijst isometrische
                training aan als de meest effectieve vorm van beweging voor bloeddrukverlaging.
              </>
            ) : (
              <>
                <span className="font-bold">Scientific research confirms this effect:</span> a
                meta-analysis of 40 clinical trials shows an average blood pressure reduction of
                6.6 mmHg, and a large-scale analysis of 270 trials identifies isometric training
                as the most effective form of exercise for lowering blood pressure.
              </>
            )}
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <StudyBadge href={META_ANALYSIS_URL}>
              {pageLang === "nl"
                ? "Meta-analyse: 40 studies, 6,6 mmHg"
                : "Meta-analysis: 40 trials, 6.6 mmHg"}
            </StudyBadge>
            <StudyBadge href={EXERCISE_COMPARISON_URL}>
              {pageLang === "nl"
                ? "Vergelijkende studie: 270 onderzoeken"
                : "Comparison study: 270 trials"}
            </StudyBadge>
          </div>
          <div className="mt-8 flex justify-center">
            <RegisterForm />
          </div>
        </div>
      </main>
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("voornaam, taal_voorkeur, stem_voorkeur")
    .eq("email", user.email)
    .maybeSingle();

  if (profileError) {
    console.error("[home] Supabase profile lookup on 'users' failed:", {
      message: profileError.message,
      details: profileError.details,
      hint: profileError.hint,
      code: profileError.code,
    });
  }

  const lang: Lang = profile?.taal_voorkeur === "en" ? "en" : "nl";
  const voice: SessionVoice = profile?.stem_voorkeur === "man" ? "man" : "vrouw";
  const isAdmin = Boolean(
    process.env.ADMIN_EMAIL
      && user.email
      && user.email.toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase(),
  );
  const testMode = Boolean(testRequested && isAdmin);
  // Admin-only test override: ?test=1&oefening=<1-20> shows that exercise instead of this week's.
  const testExerciseNumber = testMode ? parseExerciseNumber(query.oefening) : null;
  const t = copy[lang];

  let exercise: Exercise | null | undefined;
  let exerciseLoadError = false;

  try {
    if (testExerciseNumber !== null) {
      const { data: testData, error: testError } = await supabase
        .from("exercises")
        .select(EXERCISE_COLUMNS)
        .eq("nummer", testExerciseNumber)
        .maybeSingle();

      if (testError) {
        console.error("[home] Test exercise lookup failed:", testError.message);
        exerciseLoadError = true;
      } else {
        exercise = testData as Exercise | null;
      }
    } else {
      const { data: rpcData, error: rpcError } = await supabase.rpc(
        "get_current_exercise",
      );

      if (rpcError) {
        console.error("[home] get_current_exercise RPC failed:", rpcError.message);
        exerciseLoadError = true;
      } else {
        exercise = (Array.isArray(rpcData) ? rpcData[0] : rpcData) as
          | Exercise
          | null
          | undefined;
      }
    }
  } catch (err) {
    console.error("[home] get_current_exercise threw unexpectedly:", err);
    exerciseLoadError = true;
  }

  let sessionExercise: SessionExercise | null = null;
  let sessionFragments: SessionAudioFragment[] = [];
  if (exercise) {
    const { data: timerData, error: timerError } = await supabase
      .from("exercises")
      .select("sets, per_kant, hold_seconden, rondes, rust_seconden, halverwege_variant")
      .eq("nummer", exercise.nummer)
      .maybeSingle();

    if (timerError || !timerData) {
      console.error("[home] Could not load exercise timer configuration:", timerError?.message ?? "No exercise row");
    } else {
      sessionExercise = {
        nummer: exercise.nummer,
        sets: Number(timerData.sets ?? exercise.reeksen ?? 4),
        per_kant: timerData.per_kant === true,
        hold_seconden: timerData.hold_seconden == null ? null : Number(timerData.hold_seconden),
        rondes: Number(timerData.rondes ?? 1),
        rust_seconden: Number(timerData.rust_seconden ?? 60),
        halverwege_variant: timerData.halverwege_variant ?? "default",
      };

      const [sharedResult, introResult] = await Promise.all([
        supabase
          .from("audio_fragments")
          .select("key, lang, voice, variant, text, url")
          .eq("lang", lang)
          .eq("voice", voice),
        supabase
          .from("audio_intro_fragments")
          .select("exercise_nummer, lang, voice, text, url")
          .eq("exercise_nummer", exercise.nummer)
          .eq("lang", lang)
          .eq("voice", voice),
      ]);

      if (sharedResult.error) {
        console.error("[home] Could not load shared audio fragments:", sharedResult.error.message);
      }
      if (introResult.error) {
        console.error("[home] Could not load intro audio fragments:", introResult.error.message);
      }
      sessionFragments = [
        ...(sharedResult.data ?? []).map((fragment) => ({
          ...fragment,
          lang: fragment.lang as Lang,
          voice: fragment.voice === "man" ? "man" as const : "vrouw" as const,
        })),
        ...(introResult.data ?? []).map((fragment) => ({
          ...fragment,
          lang: fragment.lang as Lang,
          voice: fragment.voice === "man" ? "man" as const : "vrouw" as const,
        })),
      ];
    }
  }

  const now = new Date();
  const isoWeekNumber = getIsoWeekNumber(now);
  const { start: weekStart, end: weekEnd } = getIsoWeekRange(now);
  const weekRangeLabel = formatWeekRange(weekStart, weekEnd, lang);

  return (
    <main className="flex-1 bg-teal-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl bg-amber-50 p-5 text-base leading-relaxed text-amber-900 ring-1 ring-amber-200 sm:text-lg">
          {t.disclaimer}
        </div>

        <div className="mt-8">
          <h1 className="text-2xl font-semibold text-slate-800 sm:text-3xl">
            {t.welcome}
            {profile?.voornaam ? ` ${profile.voornaam}` : ""}
          </h1>
        </div>

        {exerciseLoadError ? (
          <p className="mt-6 text-lg text-red-600">{t.exerciseLoadError}</p>
        ) : !exercise ? (
          <p className="mt-6 text-lg text-slate-600">{t.noExercise}</p>
        ) : (
          <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-teal-100 sm:p-8">
            <div className="rounded-2xl bg-amber-50 p-5 text-lg font-medium text-amber-900 ring-1 ring-amber-200">
              {t.exerciseIntro} {isoWeekNumber}, {weekRangeLabel}
              {isAdmin && ` (${t.adminExerciseLabel} ${exercise.nummer})`}
            </div>
            <h2 className="mt-6 text-3xl font-semibold text-slate-800">
              {lang === "nl" ? exercise.titel_nl : exercise.titel_en}
              {testMode && (
                <span className="ml-2 inline-block rounded-full bg-amber-100 px-3 py-1 align-middle text-base font-semibold text-amber-900">
                  ({t.adminExerciseLabel} {exercise.nummer})
                </span>
              )}
            </h2>

            <dl className="mt-6 space-y-5">
              {(lang === "nl" ? exercise.beginpositie_nl : exercise.beginpositie_en) && (
                <div>
                  <dt className="text-base font-semibold text-slate-700">
                    {t.startPosition}
                  </dt>
                  <dd className="mt-1 text-lg text-slate-700">
                    {lang === "nl" ? exercise.beginpositie_nl : exercise.beginpositie_en}
                  </dd>
                </div>
              )}

              {(lang === "nl" ? exercise.beweging_nl : exercise.beweging_en) && (
                <div>
                  <dt className="text-base font-semibold text-slate-700">
                    {t.movement}
                  </dt>
                  <dd className="mt-1 text-lg text-slate-700">
                    {lang === "nl" ? exercise.beweging_nl : exercise.beweging_en}
                  </dd>
                </div>
              )}

              {(lang === "nl" ? exercise.detail_nl : exercise.detail_en) && (
                <div>
                  <dt className="text-base font-semibold text-slate-700">
                    {t.details}
                  </dt>
                  <dd className="mt-1 text-lg text-slate-700">
                    {lang === "nl" ? exercise.detail_nl : exercise.detail_en}
                  </dd>
                </div>
              )}
            </dl>

            <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
              {exercise.type && (
                <div>
                  <dt className="text-sm font-medium text-slate-500">{t.type}</dt>
                  <dd className="text-lg text-slate-800">{exercise.type}</dd>
                </div>
              )}
              {exercise.duur != null && (
                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    {t.duration}
                  </dt>
                  <dd className="text-lg text-slate-800">{exercise.duur}</dd>
                </div>
              )}
              {exercise.reeksen != null && (
                <div>
                  <dt className="text-sm font-medium text-slate-500">{t.sets}</dt>
                  <dd className="text-lg text-slate-800">{exercise.reeksen}</dd>
                </div>
              )}
              {exercise.intensiteit != null && (
                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    {t.intensity}
                  </dt>
                  <dd className="text-lg text-slate-800">{exercise.intensiteit}</dd>
                </div>
              )}
              {exercise.rust != null && (
                <div>
                  <dt className="text-sm font-medium text-slate-500">{t.rest}</dt>
                  <dd className="text-lg text-slate-800">{exercise.rust}</dd>
                </div>
              )}
              {exercise.sets_structure && (
                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    {t.setsStructure}
                  </dt>
                  <dd className="text-lg text-slate-800">
                    {exercise.sets_structure}
                  </dd>
                </div>
              )}
            </dl>

            {exercise.bron && (
              <p className="mt-8 text-sm text-slate-400">
                {t.source}: {exercise.bron}
              </p>
            )}

            <div className="mt-8 grid gap-6 sm:grid-cols-2">
              {exercise.foto_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={exercise.foto_url}
                  alt={`${lang === "nl" ? exercise.titel_nl : exercise.titel_en} – ${t.startPositionAlt}`}
                  className="aspect-square w-full rounded-xl bg-slate-50 object-contain"
                />
              ) : (
                <MediaPlaceholder label={t.photoPlaceholder} />
              )}

              {/* Fallback order: video, then end-position photo, then placeholder. */}
              {exercise.video_url ? (
                <video
                  controls
                  className="h-40 w-full rounded-xl bg-black object-cover"
                  src={exercise.video_url}
                />
              ) : exercise.foto_url_eind ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={exercise.foto_url_eind}
                  alt={`${lang === "nl" ? exercise.titel_nl : exercise.titel_en} – ${t.endPositionAlt}`}
                  className="aspect-square w-full rounded-xl bg-slate-50 object-contain"
                />
              ) : (
                <MediaPlaceholder label={t.videoPlaceholder} />
              )}

            </div>

            {sessionExercise ? (
              <SessionPlayer
                exercise={{
                  ...sessionExercise,
                  titel: lang === "nl" ? exercise.titel_nl : exercise.titel_en,
                }}
                fragments={sessionFragments}
                lang={lang}
                voice={voice}
                testMode={testMode}
              />
            ) : (
              <div className="mt-8">
                <MediaPlaceholder label={t.audioPlaceholder} />
              </div>
            )}
          </div>
        )}

        <p className="mt-8 text-sm leading-relaxed text-slate-500">
          {t.medicalDisclaimer}{" "}
          {/* New tab, so that a running audio session is not interrupted. */}
          <a
            href={`/terms?lang=${lang}#${DISCLAIMER_ANCHOR}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-teal-700"
          >
            disclaimer
          </a>
          .
        </p>
      </div>
    </main>
  );
}
