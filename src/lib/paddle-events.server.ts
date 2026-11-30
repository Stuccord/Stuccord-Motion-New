// What each Paddle notification changes (the webhook route,
// src/routes/api/public/paddle-webhook.ts, checks it's really from Paddle and
// applies each event once). Server-only.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** What one event changes; returns a word for the log. */
export async function applyEvent(type: string, at: string, data: unknown): Promise<string> {
  const paddle = await import("@/lib/paddle.server");

  if (type.startsWith("subscription.")) {
    const sub = data as import("@/lib/paddle.server").PaddleSubscription;
    if (!sub?.id || !sub.status) return "not a subscription";
    const { applySubscription } = await import("@/lib/billing.server");
    return applySubscription(sub, at);
  }

  if (type === "transaction.completed") {
    const tx = data as import("@/lib/paddle.server").PaddleTransaction;
    // Only credit packs; a plan's payments arrive as subscription events.
    const credits = (tx?.items ?? []).reduce((n, item) => {
      const each = paddle.packCreditsForPrice(item.price?.id);
      return n + (each ? each * Math.max(1, item.quantity ?? 1) : 0);
    }, 0);
    if (!tx?.id || credits <= 0) return "not a credit pack";
    const userId = tx.custom_data?.user_id;
    if (typeof userId !== "string" || !UUID.test(userId)) {
      console.error(`[paddle] Credit pack ${tx.id} isn't tied to an account`);
      return "unknown-user";
    }
    const { grantPack } = await import("@/lib/credits.server");
    return grantPack(userId, tx.id, credits);
  }

  if (type.startsWith("adjustment.")) {
    const adj = data as import("@/lib/paddle.server").PaddleAdjustment;
    if (adj?.action !== "refund" || adj.status !== "approved" || !adj.transaction_id) {
      return "not an approved refund";
    }
    const { revokePack, revokePlanCredits } = await import("@/lib/credits.server");
    // A plan payment refunded: what's left of the plan's credits goes too.
    if (adj.subscription_id) {
      await revokePlanCredits(adj.subscription_id);
      return "plan credits taken back";
    }
    await revokePack(adj.transaction_id);
    return "pack taken back (if it was one)";
  }

  return "ignored";
}
