// The Billing page's server side: your plan, opening Paddle's checkout for a
// plan, moving between paid plans, and Paddle's page for managing the
// subscription (card, invoices, cancel). Plans change only through the Paddle
// webhook (or Paddle's answer to a plan change), never from the browser.

import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CREDIT_PACK_IDS, PAID_PLAN_IDS, isUpgrade, type PlanId } from "@/lib/plans";

const PlanChoice = z.object({
  plan: z.enum(PAID_PLAN_IDS),
  interval: z.enum(["month", "year"]),
});

async function savedSubscription(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Your plan, your subscription (if any) and whether checkout is set up. */
export const getBilling = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { planOfRow } = await import("@/lib/billing.server");
    const { paddleClientConfig, paddleReady, packsReady } = await import("@/lib/paddle.server");
    const { creditBalance } = await import("@/lib/credits.server");
    const { isAppOwner } = await import("@/lib/owner.server");
    // Before the subscriptions table exists (migration not run): everyone is Free.
    const sub = await savedSubscription(context.userId).catch((e: Error) => {
      console.error("[billing] Couldn't read the subscription:", e.message);
      return null;
    });
    const plan: PlanId = planOfRow(sub);
    return {
      plan,
      owner: isAppOwner(context.userId),
      ready: paddleReady(),
      packsReady: packsReady(),
      credits: await creditBalance(context.userId).catch((e: Error) => {
        // Before the credits tables exist (migration not run).
        console.error("[billing] Couldn't read the credits:", e.message);
        return { balance: 0, unlimited: false };
      }),
      paddle: paddleClientConfig(),
      email: typeof context.claims.email === "string" ? context.claims.email : null,
      subscription:
        sub && plan !== "free"
          ? {
              status: sub.status,
              interval: (sub.billing_interval ?? "month") as "month" | "year",
              renewsAt: sub.cancel_at ? null : sub.current_period_end,
              endsAt: sub.cancel_at,
              pastDue: sub.status === "past_due",
            }
          : null,
    };
  });

/**
 * Starts paying for a plan: a Paddle transaction made here (so the account it's
 * for can't be changed in the browser), opened by Paddle's checkout in the page.
 */
export const startCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => PlanChoice.parse(d))
  .handler(async ({ data, context }) => {
    const { planOfRow } = await import("@/lib/billing.server");
    const { paddleApi, priceIdFor } = await import("@/lib/paddle.server");
    const sub = await savedSubscription(context.userId);
    if (planOfRow(sub) !== "free") {
      throw new Error("You already have a plan. Change it with the plan buttons instead.");
    }
    const priceId = priceIdFor(data.plan, data.interval);
    if (!priceId) throw new Error("Payments aren't set up yet.");
    const tx = await paddleApi<{ id: string }>("POST", "/transactions", {
      items: [{ price_id: priceId, quantity: 1 }],
      custom_data: { user_id: context.userId },
      // Someone who paid before keeps their Paddle customer (and saved details).
      ...(sub?.paddle_customer_id ? { customer_id: sub.paddle_customer_id } : {}),
    });
    return { transactionId: tx.id, knownCustomer: !!sub?.paddle_customer_id };
  });

/**
 * Moves a running subscription to another plan or interval. An upgrade is
 * charged now for the days left in the billing period (refused if the card
 * fails) and gives extra credits for those days. A downgrade gives no refund:
 * the lower price starts at the next bill, and this month's credits stay.
 */
export const changePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => PlanChoice.parse(d))
  .handler(async ({ data, context }) => {
    const { applySubscription, planOfRow } = await import("@/lib/billing.server");
    const { paddleApi, priceIdFor } = await import("@/lib/paddle.server");
    const sub = await savedSubscription(context.userId);
    if (!sub?.paddle_subscription_id || planOfRow(sub) === "free") {
      throw new Error("You don't have a plan to change. Pick one to start.");
    }
    const priceId = priceIdFor(data.plan, data.interval);
    if (!priceId) throw new Error("Payments aren't set up yet.");
    if (priceId === sub.paddle_price_id) return { changed: false };
    const { ensurePlanCredits } = await import("@/lib/credits.server");
    const from = {
      plan: planOfRow(sub),
      interval: (sub.billing_interval ?? "month") as "month" | "year",
    };
    const upgrade = isUpgrade(from, data);
    // This month's credits for the current plan first, so an upgrade only adds
    // the extra for the days left on top of them.
    await ensurePlanCredits(context.userId);
    const updated = await paddleApi<import("@/lib/paddle.server").PaddleSubscription>(
      "PATCH",
      `/subscriptions/${encodeURIComponent(sub.paddle_subscription_id)}`,
      {
        items: [{ price_id: priceId, quantity: 1 }],
        ...(upgrade
          ? { proration_billing_mode: "prorated_immediately", on_payment_failure: "prevent_change" }
          : { proration_billing_mode: "do_not_bill" }),
      },
    );
    // Saved now so the new limits apply at once (the webhook says the same later).
    await applySubscription(
      { ...updated, custom_data: { user_id: context.userId } },
      updated.updated_at ?? new Date().toISOString(),
    );
    if (upgrade) await ensurePlanCredits(context.userId);
    return { changed: true, upgrade };
  });

/** A link to Paddle's page for this subscription: card, invoices, cancelling. */
export const manageSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { paddleApi } = await import("@/lib/paddle.server");
    const sub = await savedSubscription(context.userId);
    if (!sub?.paddle_customer_id) throw new Error("There's no subscription to manage yet.");
    const portal = await paddleApi<{ urls?: { general?: { overview?: string } } }>(
      "POST",
      `/customers/${encodeURIComponent(sub.paddle_customer_id)}/portal-sessions`,
      sub.paddle_subscription_id ? { subscription_ids: [sub.paddle_subscription_id] } : {},
    );
    const url = portal.urls?.general?.overview;
    if (!url) throw new Error("Couldn't open the subscription page. Try again in a moment.");
    return { url };
  });

/** Your credits (the app bar and the editor show them). */
export const getCredits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { creditBalance } = await import("@/lib/credits.server");
    try {
      return await creditBalance(context.userId);
    } catch (e) {
      console.error("[credits] Couldn't read the credits:", e instanceof Error ? e.message : e);
      return { balance: 0, unlimited: false, unknown: true };
    }
  });

/** Starts buying a credit pack: a Paddle transaction for it, opened by the checkout in the page. */
export const buyCredits = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ pack: z.enum(CREDIT_PACK_IDS) }).parse(d))
  .handler(async ({ data, context }) => {
    const { paddleApi, packPriceId } = await import("@/lib/paddle.server");
    const priceId = packPriceId(data.pack);
    if (!priceId) throw new Error("Credit packs aren't set up yet.");
    const sub = await savedSubscription(context.userId).catch(() => null);
    const tx = await paddleApi<{ id: string }>("POST", "/transactions", {
      items: [{ price_id: priceId, quantity: 1 }],
      custom_data: { user_id: context.userId },
      ...(sub?.paddle_customer_id ? { customer_id: sub.paddle_customer_id } : {}),
    });
    return { transactionId: tx.id, knownCustomer: !!sub?.paddle_customer_id };
  });
