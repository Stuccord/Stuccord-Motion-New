// Animated story scenes: a story picture brought to life as a 5-second clip
// on Higgsfield (story-clips.server.ts). Two steps, so no request stays open
// for the minutes a clip takes: start (checks edit rights, takes the clip's
// credits, sends the picture, returns a signed ticket), then check, again
// every few seconds, until the clip is stored next to its picture in the
// project's folder of motion-images; the caller puts its path on the scene's
// picture (image.clip) and saves the plan.
//
// Each clip started costs CREDIT_COSTS.clip credits (redos and retries
// too); a clip the AI service fails to make gives them back. The app's owner
// spends none. Finished clips are recorded in motion_image_runs under their
// own model.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  MAX_SCENE_PROMPT,
  SCENE_BUCKET,
  SCENE_CLIP_MODEL,
  sceneImageFolder,
} from "@/lib/motion-plan";
import { hmacHex } from "@/lib/motion-plan.functions";
import { projectForEdit } from "@/lib/projects.functions";
import { CREDIT_COSTS } from "@/lib/plans";

const inFolder = (path: string, folder: string) =>
  path.startsWith(folder) && !path.includes("..") && path.length <= 300;

/** The ticket that ties a Higgsfield request to the project and picture it was started for. */
async function ticketFor(projectId: string, requestId: string, imagePath: string) {
  const secret = process.env.HF_API_KEY_SECRET?.trim();
  if (!secret) throw new Error("AI clips aren't set up yet (the Higgsfield key is missing).");
  return hmacHex(`scene-clip:${secret}`, `${projectId}\n${requestId}\n${imagePath}`);
}

/** Whether the account has the credits for one clip (the owner always has). */
export async function clipAllowance(userId: string) {
  const { creditBalance } = await import("@/lib/credits.server");
  const credits = await creditBalance(userId);
  return { ...credits, ok: credits.unlimited || credits.balance >= CREDIT_COSTS.clip };
}

/** Why no (more) clips can be made: not enough credits. */
export function clipRefusal(balance: number): string {
  return (
    `An animated picture needs ${CREDIT_COSTS.clip} credits and you have ${balance}, ` +
    "so this video keeps its still pictures. Get more on the Billing page."
  )
}

/** How a clip's credits are found again (by its Higgsfield request). */
const clipRef = (requestId: string) => `clip:${requestId}`;

/** Starts bringing one of the project's story pictures to life; returns a ticket to check it with. */
export const startSceneClip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        project_id: z.string().uuid(),
        /** The picture (one of this project's) to animate. */
        image_path: z.string().min(1).max(300),
        /** What the scene shows (its picture's description). */
        prompt: z.string().trim().min(3).max(MAX_SCENE_PROMPT),
      })
      .parse(d),
  )
  .handler(({ data, context }) => startClipFor(context.supabase, context.userId, data));

export async function startClipFor(
  db: SupabaseClient<Database>,
  userId: string,
  data: { project_id: string; image_path: string; prompt: string },
) {
  const { project } = await projectForEdit(db, data.project_id, userId);
  const folder = sceneImageFolder(project.user_id, project.id);
  if (!inFolder(data.image_path, folder) || data.image_path.endsWith(".mp4")) {
    throw new Error("That picture isn't one of this project's.");
  }
  // Paid for before it's sent; given back if it never reaches the AI service
  // (here) or the AI service fails to make it (checkClipFor).
  const { refundCredits, spendCredits, tagSpend } = await import("@/lib/credits.server");
  const spend = await spendCredits(userId, "clip", CREDIT_COSTS.clip, { projectId: project.id });
  const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
  const { data: blob } = await admin.storage.from(SCENE_BUCKET).download(data.image_path);
  if (!blob) {
    await refundCredits(spend);
    throw new Error("That picture is missing. Make it again.");
  }
  const { startClip, ClipError } = await import("@/lib/story-clips.server");
  let requestId: string;
  try {
    requestId = await startClip(
      { data: new Uint8Array(await blob.arrayBuffer()), mimeType: blob.type || "image/png" },
      data.prompt,
      project.aspect_ratio,
    );
  } catch (e) {
    await refundCredits(spend);
    throw new Error(e instanceof ClipError ? e.message : "Couldn't start the clip.");
  }
  await tagSpend(spend, clipRef(requestId));
  return {
    request_id: requestId,
    ticket: await ticketFor(project.id, requestId, data.image_path),
    started_at: Date.now(),
  };
}

/** Checks a started clip: still being made, or stored (its path), or failed (a message). */
export const checkSceneClip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    z
      .object({
        project_id: z.string().uuid(),
        request_id: z.string().min(1).max(200),
        image_path: z.string().min(1).max(300),
        ticket: z.string().regex(/^[0-9a-f]{64}$/),
      })
      .parse(d),
  )
  .handler(({ data, context }) => checkClipFor(context.supabase, context.userId, data));

export async function checkClipFor(
  db: SupabaseClient<Database>,
  userId: string,
  data: { project_id: string; request_id: string; image_path: string; ticket: string },
) {
  const { project } = await projectForEdit(db, data.project_id, userId);
  if (data.ticket !== (await ticketFor(project.id, data.request_id, data.image_path))) {
    throw new Error("That clip wasn't started for this picture.");
  }
  const { checkClip } = await import("@/lib/story-clips.server");
  const result = await checkClip(data.request_id);
  if (result.state === "running") return { state: "running" as const };
  if (result.state === "failed") {
    // The AI service didn't make it: its credits go back (once).
    const { refundByRef } = await import("@/lib/credits.server");
    await refundByRef(clipRef(data.request_id));
    return { state: "failed" as const, error: result.error, retry: result.retry };
  }

  const { supabaseAdmin: admin } = await import("@/integrations/supabase/client.server");
  // Counted once made (Higgsfield charges for it even if storing fails).
  const { error: runErr } = await admin.from("motion_image_runs").insert({
    user_id: userId,
    team_id: project.team_id,
    project_id: project.id,
    model: SCENE_CLIP_MODEL,
  });
  if (runErr) console.warn("[story-clips] Couldn't record the clip:", runErr.message);
  const folder = sceneImageFolder(project.user_id, project.id);
  const path = `${folder}${crypto.randomUUID()}.mp4`;
  const { error: upErr } = await admin.storage
    .from(SCENE_BUCKET)
    .upload(path, result.video, { contentType: "video/mp4", upsert: false });
  if (upErr) throw new Error(`Couldn't store the clip: ${upErr.message}`);
  return { state: "done" as const, path };
}
