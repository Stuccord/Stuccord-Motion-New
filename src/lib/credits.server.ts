// Credits: what an account has, the plan's monthly credits, spending them on
// an AI action and giving them back when it fails, and credit packs.
// Server-only. The database does the spending (spend_credits, which locks the
// credits it takes, so two actions at once can't use the same ones; see
// supabase/migrations/20261130130000_credits.sql).
//
// A plan's credits come each billing month: for a paid plan, months counted
// from its renewal date (a yearly plan too, a month's worth each month); for
// Free, calendar months. They end with that month. Moving up a plan mid-month
// adds the difference for the part of the month that's left (Paddle charges
// for those days only), once. Pack credits last PACK_CREDITS_DAYS.

import { isAppOwner } from "@/lib/owner.server";
import { PACK_CREDITS_DAYS, PLANS, type CreditAction, type PlanId } from "@/lib/plans";
import { planOfRow } from "@/lib/billing.server";

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Thrown when an action needs more credits than the account has. */
export class NotEnoughCredits extends Error {
  constructor(
    public needed: number,
    public balance: number,
  ) {
    super(
      `This needs ${needed} credit${needed === 1 ? "" : "s"} and you have ${balance}. ` +
        "Get more on the Billing page (a bigger plan or a credit pack).",
    );
  }
}

/** One month after `d` (the same day, or the month's last day when it's shorter). */
export function addMonth(d: Date, months = 1): Date {
  const out = new Date(d);
  const day = out.getUTCDate();
  out.setUTCDate(1);
  out.setUTCMonth(out.getUTCMonth() + months);
  const last = new Date(Date.UTC(out.getUTCFullYear(), out.getUTCMonth() + 1, 0)).getUTCDate();
  out.setUTCDate(Math.min(day, last));
  return out;
}

/**
 * The credit month `now` is in: for a paid plan, counted back (or on) from
 * the date it renews; for Free, the calendar month.
 */
export function creditMonth(
  plan: PlanId,
  periodEnd: string | null | undefined,
  now = new Date(),
): { start: Date; end: Date } {
  const anchor = periodEnd ? new Date(periodEnd) : null;
  if (plan === "free" || !anchor || Number.isNaN(anchor.getTime())) {
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    return { start, end: addMonth(start) };
  }
  // Whole months from the renewal date: the last one starting on or before
  // now (back from it, or forward if it has passed and Paddle hasn't said yet).
  let m = -1;
  while (addMonth(anchor, m) > now && m > -24) m--;
  while (addMonth(anchor, m + 1) <= now && m < 24) m++;
  return { start: addMonth(anchor, m), end: addMonth(anchor, m + 1) };
}

/**
 * The extra credits for moving up a plan `now`: the difference for the part
 * of the credit month that's left, rounded up.
 */
export function upgradeCredits(
  difference: number,
  month: { start: Date; end: Date },
  now = new Date(),
): number {
  const length = month.end.getTime() - month.start.getTime();
  if (difference <= 0 || length <= 0) return 0;
  const left = Math.min(1, Math.max(0, (month.end.getTime() - now.getTime()) / length));
  return Math.ceil(difference * left);
}

/** Makes sure this month's plan credits have been given (once; the difference after an upgrade). */
export async function ensurePlanCredits(userId: string, now = new Date()): Promise<void> {
  const db = await admin();
  const { data: sub } = await db
    .from("subscriptions")
    .select("plan, status, current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  const plan = planOfRow(sub);
  const month = creditMonth(plan, plan === "free" ? null : sub?.current_period_end, now);
  const base = `plan:${userId}:${month.start.toISOString()}`;
  const { data: given, error } = await db
    .from("credit_grants")
    .select("amount, ref")
    .eq("user_id", userId)
    .like("ref", `${base}%`);
  if (error) throw new Error(error.message);
  const had = (given ?? []).reduce((n, g) => n + g.amount, 0);
  const full = PLANS[plan].monthlyCredits - had;
  if (full <= 0) return;
  // The first grant of the month is whole; the extra for a better plan (one
  // each) only covers the days left, like Paddle's charge for the upgrade.
  const topUp = (given ?? []).length > 0;
  const due = topUp ? upgradeCredits(full, month, now) : full;
  if (due <= 0) return;
  const ref = topUp ? `${base}:${plan}` : base;
  const { error: gErr } = await db.from("credit_grants").insert({
    user_id: userId,
    source: "plan",
    ref,
    amount: due,
    remaining: due,
    expires_at: month.end.toISOString(),
  });
  // Already given by a request at the same moment: fine.
  if (gErr && gErr.code !== "23505") throw new Error(gErr.message);
}

/** Credits the account can spend now (the owner: no limit). */
export async function creditBalance(
  userId: string,
): Promise<{ balance: number; unlimited: boolean }> {
  if (isAppOwner(userId)) return { balance: 0, unlimited: true };
  await ensurePlanCredits(userId);
  const db = await admin();
  const { data, error } = await db
    .from("credit_grants")
    .select("remaining")
    .eq("user_id", userId)
    .gt("remaining", 0)
    .gt("expires_at", new Date().toISOString());
  if (error) throw new Error(error.message);
  return { balance: (data ?? []).reduce((n, g) => n + g.remaining, 0), unlimited: false };
}

/**
 * Spends credits on an action, before it's made; returns the spend's id (to
 * give it back if the action fails), or null for the owner (no credits).
 * Throws NotEnoughCredits when there aren't enough.
 */
export async function spendCredits(
  userId: string,
  action: CreditAction,
  amount: number,
  o: { projectId?: string | null; ref?: string | null } = {},
): Promise<string | null> {
  if (isAppOwner(userId)) return null;
  await ensurePlanCredits(userId);
  const db = await admin();
  const { data, error } = await db.rpc("spend_credits", {
    p_user: userId,
    p_amount: amount,
    p_action: action,
    p_project: o.projectId ?? null,
    p_ref: o.ref ?? null,
  });
  if (error) {
    if (/not_enough_credits/.test(error.message)) {
      throw new NotEnoughCredits(amount, (await creditBalance(userId)).balance);
    }
    throw new Error(`Couldn't use your credits: ${error.message}`);
  }
  return data;
}

/** Gives a spend's credits back (once). Never throws: a failed refund is logged. */
export async function refundCredits(spendId: string | null | undefined): Promise<void> {
  if (!spendId) return;
  try {
    const db = await admin();
    const { error } = await db.rpc("refund_credits", { p_spend: spendId });
    if (error) console.error("[credits] Couldn't give credits back:", error.message);
  } catch (e) {
    console.error("[credits] Couldn't give credits back:", e);
  }
}

/** Ties a spend to the work it paid for (e.g. clip:<request id>), to find it later. */
export async function tagSpend(spendId: string | null, ref: string): Promise<void> {
  if (!spendId) return;
  const db = await admin();
  const { error } = await db.from("credit_spends").update({ ref }).eq("id", spendId);
  if (error) console.error("[credits] Couldn't tag a spend:", error.message);
}

/** Gives back the credits spent on the work tagged `ref` (once; refs are unique per piece of work). */
export async function refundByRef(ref: string): Promise<void> {
  const db = await admin();
  const { data } = await db
    .from("credit_spends")
    .select("id")
    .eq("ref", ref)
    .is("refunded_at", null);
  for (const s of data ?? []) await refundCredits(s.id);
}

/** Adds a credit pack's credits (once per Paddle transaction). */
export async function grantPack(
  userId: string,
  transactionId: string,
  credits: number,
  now = new Date(),
): Promise<"granted" | "already"> {
  const db = await admin();
  const expires = new Date(now.getTime() + PACK_CREDITS_DAYS * 24 * 60 * 60 * 1000);
  const { error } = await db.from("credit_grants").insert({
    user_id: userId,
    source: "pack",
    ref: `pack:${transactionId}`,
    amount: credits,
    remaining: credits,
    expires_at: expires.toISOString(),
  });
  if (error?.code === "23505") return "already";
  if (error) throw new Error(`Couldn't add the credits: ${error.message}`);
  return "granted";
}

/** Takes back what's left of a refunded pack's credits. */
export async function revokePack(transactionId: string): Promise<void> {
  const db = await admin();
  const { error } = await db
    .from("credit_grants")
    .update({ remaining: 0 })
    .eq("ref", `pack:${transactionId}`);
  if (error) throw new Error(`Couldn't take back the pack: ${error.message}`);
}

/**
 * Takes back what's left of the plan credits of the account a refunded
 * subscription belongs to (so a refund can't be kept and its credits used).
 */
export async function revokePlanCredits(subscriptionId: string): Promise<void> {
  const db = await admin();
  const { data: sub } = await db
    .from("subscriptions")
    .select("user_id")
    .eq("paddle_subscription_id", subscriptionId)
    .maybeSingle();
  if (!sub?.user_id) {
    console.error(`[credits] Refunded subscription ${subscriptionId} isn't tied to an account`);
    return;
  }
  const { error } = await db
    .from("credit_grants")
    .update({ remaining: 0 })
    .eq("user_id", sub.user_id)
    .eq("source", "plan")
    .gt("remaining", 0);
  if (error) throw new Error(`Couldn't take back the plan credits: ${error.message}`);
}
