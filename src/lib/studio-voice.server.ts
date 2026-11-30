// Studio voice (AI voice isolation, see noise-removal.ts): the monthly
// allowance, and the isolated voices already made. A recording is isolated
// once (the render worker saves the answer next to it, isolatedVoicePath)
// and reused by every export and preview after that, so it's counted once:
// one voice_isolation_usage row per recording, written when it's first
// asked for.

import { isolatedVoicePath } from "@/lib/noise-removal";
import { creditBalance, NotEnoughCredits, refundCredits, spendCredits } from "@/lib/credits.server";
import { CREDIT_COSTS, studioVoiceCredits } from "@/lib/plans";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

function monthStartIso(): string {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

/** Seconds of Studio voice used this month, what a minute costs, and your credits. */
export async function studioVoiceUsage(userId: string): Promise<{
  usedSeconds: number;
  perMinute: number;
  credits: { balance: number; unlimited: boolean };
}> {
  const db = await admin();
  const { data, error } = await db
    .from("voice_isolation_usage")
    .select("seconds")
    .eq("user_id", userId)
    .gte("created_at", monthStartIso());
  if (error) throw new Error(error.message);
  const usedSeconds = (data ?? []).reduce((s, r) => s + (r.seconds ?? 0), 0);
  return {
    usedSeconds,
    perMinute: CREDIT_COSTS.studio_voice_minute,
    credits: await creditBalance(userId),
  };
}

/** A recording's isolated voice, if it's been made: a link to it (good for `seconds`). */
export async function isolatedVoiceLink(path: string, seconds: number): Promise<string | null> {
  const db = await admin();
  const { data } = await db.storage
    .from("raw-clips")
    .createSignedUrl(isolatedVoicePath(path), seconds);
  return data?.signedUrl ?? null;
}

/** Where the worker saves a recording's isolated voice. */
export async function isolatedVoiceUpload(path: string): Promise<string | null> {
  const db = await admin();
  const { data } = await db.storage
    .from("raw-clips")
    .createSignedUploadUrl(isolatedVoicePath(path), { upsert: true });
  return data?.signedUrl ?? null;
}

/**
 * Which of these recordings may be isolated for this person: ones already
 * paid for (by anyone: the answer is shared) cost nothing more; new ones
 * are paid for now in credits (CREDIT_COSTS.studio_voice_minute a minute).
 * Returns the recordings allowed, and the ones left out for want of credits.
 */
export async function claimIsolation(
  userId: string,
  projectId: string,
  recordings: { path: string; seconds: number }[],
): Promise<{ allowed: Set<string>; over: string[] }> {
  const allowed = new Set<string>();
  const over: string[] = [];
  if (!recordings.length) return { allowed, over };
  const db = await admin();
  const { data: paid, error } = await db
    .from("voice_isolation_usage")
    .select("storage_path")
    .in(
      "storage_path",
      recordings.map((r) => r.path),
    );
  if (error) throw new Error(error.message);
  const already = new Set((paid ?? []).map((r) => r.storage_path));
  for (const r of recordings) {
    if (already.has(r.path)) {
      allowed.add(r.path);
      continue;
    }
    // Paid once per recording, before it's isolated.
    const seconds = Math.max(1, Math.ceil(r.seconds));
    let spend: string | null;
    try {
      spend = await spendCredits(userId, "studio_voice", studioVoiceCredits(seconds), {
        projectId,
        ref: `studio:${r.path}`,
      });
    } catch (e) {
      if (e instanceof NotEnoughCredits) {
        over.push(r.path);
        continue;
      }
      throw e;
    }
    const { error: iErr } = await db.from("voice_isolation_usage").insert({
      user_id: userId,
      project_id: projectId,
      storage_path: r.path,
      seconds,
    });
    if (iErr) {
      await refundCredits(spend);
      throw new Error(iErr.message);
    }
    already.add(r.path);
    allowed.add(r.path);
  }
  return { allowed, over };
}
