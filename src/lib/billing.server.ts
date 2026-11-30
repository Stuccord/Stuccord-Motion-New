// Who is on which plan: a person's comes from their Paddle subscription (the
// subscriptions table, written by the Paddle webhook), a team's is the better
// of its own plan and its owner's. Server-only; limits are enforced on the
// server (src/lib/plans.ts has what each plan includes).

import { betterPlan, isPlanId, planFor, type Plan, type PlanId } from "@/lib/plans";
import { planForPrice, type PaddleSubscription } from "@/lib/paddle.server";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/**
 * Paddle statuses that give the plan: paid (active), or a renewal being
 * retried (past_due). Never a free trial ("trialing"): nobody gets a plan or
 * its credits before they've paid, even if a trial is set up in Paddle.
 */
const KEEPS_PLAN = new Set(["active", "past_due"]);

/** The plan a subscription row gives (Free once it's cancelled or paused). */
export function planOfRow(row: { plan: string; status: string } | null | undefined): PlanId {
  if (!row || !KEEPS_PLAN.has(row.status) || !isPlanId(row.plan)) return "free";
  return row.plan;
}

/** A person's own plan (their personal workspace, music, voices and clips). */
export async function userPlanId(userId: string): Promise<PlanId> {
  const db = await admin();
  const { data, error } = await db
    .from("subscriptions")
    .select("plan, status")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    // Never block someone because the count failed: Free is the floor.
    console.error("[billing] Couldn't read a subscription:", error.message);
    return "free";
  }
  return planOfRow(data);
}

export async function userPlan(userId: string): Promise<Plan> {
  return planFor(await userPlanId(userId));
}

/** A team's plan: its own (teams.plan) or its owner's, whichever is better. */
export async function teamPlanId(teamId: string, teamPlan?: string | null): Promise<PlanId> {
  const db = await admin();
  let own = teamPlan;
  if (own === undefined) {
    const { data } = await db.from("teams").select("plan").eq("id", teamId).maybeSingle();
    own = data?.plan ?? null;
  }
  const { data: owner } = await db
    .from("team_members")
    .select("user_id")
    .eq("team_id", teamId)
    .eq("role", "owner")
    .maybeSingle();
  const ownerPlan = owner?.user_id ? await userPlanId(owner.user_id) : "free";
  return betterPlan(isPlanId(own) ? own : "free", ownerPlan);
}

export async function teamPlan(teamId: string, teamPlanValue?: string | null): Promise<Plan> {
  return planFor(await teamPlanId(teamId, teamPlanValue));
}

/** The plan of a workspace: a team's, or the person's own (teamId null). */
export async function workspacePlan(userId: string, teamId: string | null): Promise<Plan> {
  return teamId ? teamPlan(teamId) : userPlan(userId);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Saves what a Paddle subscription says now (from a webhook, or from the
 * answer to a plan change). `at` is when Paddle says it happened; an older
 * update than the one saved is skipped. Returns what it did, for the log.
 */
export async function applySubscription(
  sub: PaddleSubscription,
  at: string,
): Promise<"saved" | "stale" | "unknown-user" | "unknown-price"> {
  const db = await admin();
  const priceId = sub.items?.map((i) => i.price?.id).find(Boolean) ?? null;
  const mapped = planForPrice(priceId);
  if (!mapped) {
    console.error(`[billing] Subscription ${sub.id} has a price the app doesn't know: ${priceId}`);
    return "unknown-price";
  }

  // Whose it is: the account the checkout was opened for, else the row
  // already saved for this subscription or Paddle customer.
  const fromCheckout = sub.custom_data?.user_id;
  let userId = typeof fromCheckout === "string" && UUID.test(fromCheckout) ? fromCheckout : null;
  if (!userId) {
    const { data } = await db
      .from("subscriptions")
      .select("user_id")
      .eq("paddle_subscription_id", sub.id)
      .maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId && sub.customer_id) {
    const { data } = await db
      .from("subscriptions")
      .select("user_id")
      .eq("paddle_customer_id", sub.customer_id)
      .limit(1)
      .maybeSingle();
    userId = data?.user_id ?? null;
  }
  if (!userId) {
    console.error(`[billing] Subscription ${sub.id} isn't tied to an account`);
    return "unknown-user";
  }

  const { data: saved } = await db
    .from("subscriptions")
    .select("paddle_subscription_id, status, last_event_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (saved) {
    const sameSub = saved.paddle_subscription_id === sub.id;
    // An older update than the one saved (Paddle doesn't promise the order).
    if (sameSub && saved.last_event_at && Date.parse(saved.last_event_at) > Date.parse(at)) {
      return "stale";
    }
    // An old subscription ending must not undo a newer one that's running.
    if (!sameSub && KEEPS_PLAN.has(saved.status) && !KEEPS_PLAN.has(sub.status)) {
      return "stale";
    }
  }

  const cancelAt =
    sub.scheduled_change?.action === "cancel" ? (sub.scheduled_change.effective_at ?? null) : null;
  const { error } = await db.from("subscriptions").upsert(
    {
      user_id: userId,
      plan: KEEPS_PLAN.has(sub.status) ? mapped.plan : "free",
      status: sub.status,
      billing_interval: mapped.interval,
      paddle_subscription_id: sub.id,
      paddle_customer_id: sub.customer_id ?? null,
      paddle_price_id: priceId,
      current_period_end: sub.current_billing_period?.ends_at ?? null,
      cancel_at: cancelAt,
      last_event_at: at,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error(`Couldn't save the subscription: ${error.message}`);
  return "saved";
}
