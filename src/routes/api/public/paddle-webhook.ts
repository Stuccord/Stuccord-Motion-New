import { createFileRoute } from "@tanstack/react-router";

/**
 * Paddle's notifications (Paddle > Developer tools > Notifications, pointed
 * at https://<app>/api/public/paddle-webhook, with subscription.*,
 * transaction.completed and adjustment.* ticked). Signed in the
 * Paddle-Signature header with PADDLE_WEBHOOK_SECRET. Each event is applied
 * once (billing_events); a 5xx answer makes Paddle try again later.
 *
 * - subscription.*: the account's plan (and so its monthly credits).
 * - transaction.completed: a credit pack paid for: its credits are added.
 * - adjustment.*: a pack refunded: what's left of its credits is taken back.
 */
export const Route = createFileRoute("/api/public/paddle-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { verifyPaddleSignature, webhookSecret } = await import("@/lib/paddle.server");
        const secret = webhookSecret();
        if (!secret) return new Response("Payments not configured", { status: 503 });

        const body = await request.text();
        if (!verifyPaddleSignature(body, request.headers.get("paddle-signature"), secret)) {
          return new Response("Invalid signature", { status: 401 });
        }

        let event: { event_id?: string; event_type?: string; occurred_at?: string; data?: unknown };
        try {
          event = JSON.parse(body);
        } catch {
          return new Response("Bad JSON", { status: 400 });
        }
        const { event_id: id, event_type: type, occurred_at: at } = event;
        if (!id || !type || !at) return new Response("Missing fields", { status: 400 });

        const handled =
          type.startsWith("subscription.") ||
          type === "transaction.completed" ||
          type.startsWith("adjustment.");
        if (!handled) return new Response("ok");

        const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
        const { data: seen } = await db
          .from("billing_events")
          .select("event_id")
          .eq("event_id", id)
          .maybeSingle();
        if (seen) return new Response("ok (already applied)");

        try {
          const { applyEvent } = await import("@/lib/paddle-events.server");
          const result = await applyEvent(type, at, event.data);
          console.log(`[paddle] ${type} ${id}: ${result}`);
        } catch (e) {
          console.error(`[paddle] ${type} ${id} failed:`, e instanceof Error ? e.message : e);
          return new Response("Couldn't apply it; try again", { status: 500 });
        }
        await db.from("billing_events").insert({ event_id: id, event_type: type });
        return new Response("ok");
      },
    },
  },
});
