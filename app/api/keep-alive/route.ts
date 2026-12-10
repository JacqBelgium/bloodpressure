import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { safeErrorInfo } from "@/lib/mask-email";

// Supabase pauses free-tier projects when there is too little user activity
// on the database. This endpoint generates that activity: on every call it
// runs six real read queries with the service client (five table reads and
// one call of get_current_exercise()). No personal data is read or returned:
// the users query is a count with head:true.
//
// This endpoint is NOT read-only: as a last step it permanently deletes all
// rows of support_log (the help desk log) older than 90 days, the retention
// period promised in the privacy statement. The number of deleted rows is
// returned as "purged". The delete grant is in sql/012_delete_grants.sql.
//
// Called by .github/workflows/keep-supabase-alive.yml.
// Accepts GET and POST so a scheduler using either method gets no 405.
// Protected with the same CRON_SECRET bearer check as /api/send-weekly-emails.

const SUPPORT_LOG_RETENTION_DAYS = 90;

type Admin = ReturnType<typeof createAdminClient>;
type QueryError = { code?: string; message: string } | null;

const QUERIES: { name: string; run: (admin: Admin) => PromiseLike<{ error: QueryError }> }[] = [
  { name: "exercises", run: (admin) => admin.from("exercises").select("nummer").limit(1) },
  { name: "audio_fragments", run: (admin) => admin.from("audio_fragments").select("key").limit(1) },
  {
    name: "audio_intro_fragments",
    run: (admin) => admin.from("audio_intro_fragments").select("exercise_nummer").limit(1),
  },
  { name: "support_faq", run: (admin) => admin.from("support_faq").select("id").limit(1) },
  {
    name: "users_count",
    run: (admin) => admin.from("users").select("email", { count: "exact", head: true }),
  },
  { name: "get_current_exercise", run: (admin) => admin.rpc("get_current_exercise") },
];

async function handle(request: NextRequest) {
  const expectedSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!expectedSecret || authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  for (const query of QUERIES) {
    const { error } = await query.run(admin);
    if (error) {
      console.error("[keep-alive] query failed:", {
        query: query.name,
        ...safeErrorInfo(error),
      });
      return NextResponse.json({ ok: false, failed: query.name }, { status: 500 });
    }
  }

  const cutoff = new Date(Date.now() - SUPPORT_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const { error: purgeError, count: purged } = await admin
    .from("support_log")
    .delete({ count: "exact" })
    .lt("created_at", cutoff.toISOString());

  if (purgeError) {
    console.error("[keep-alive] query failed:", {
      query: "support_log_purge",
      ...safeErrorInfo(purgeError),
    });
    return NextResponse.json({ ok: false, failed: "support_log_purge" }, { status: 500 });
  }

  return NextResponse.json(
    { ok: true, queries: QUERIES.length, purged: purged ?? 0, at: new Date().toISOString() },
    { status: 200 },
  );
}

export async function GET(request: NextRequest) {
  return handle(request);
}

export async function POST(request: NextRequest) {
  return handle(request);
}
