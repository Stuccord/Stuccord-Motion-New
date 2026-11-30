// Paddle Billing: the settings, its API, and checking that a webhook really
// came from Paddle. Server-only.
//
// Settings (Render, the app's web service):
//   PADDLE_ENV               "sandbox" (test cards, no real money) or "production"
//   PADDLE_API_KEY           Paddle > Developer tools > Authentication (API key)
//   PADDLE_CLIENT_TOKEN      Paddle > Developer tools > Authentication (client-side token)
//   PADDLE_WEBHOOK_SECRET    Paddle > Developer tools > Notifications (the destination's secret key)
//   PADDLE_PRICE_CREATOR_MONTH, PADDLE_PRICE_CREATOR_YEAR,
//   PADDLE_PRICE_PRO_MONTH,  PADDLE_PRICE_PRO_YEAR   the price ids (pri_…) of each plan
//   PADDLE_PRICE_PACK_100,   PADDLE_PRICE_PACK_500   one-off prices of the credit packs

import { createHmac, timingSafeEqual } from "crypto";
import {
  CREDIT_PACKS,
  PAID_PLAN_IDS,
  type BillingInterval,
  type CreditPackId,
  type PaidPlanId,
} from "@/lib/plans";

const env = (key: string) => process.env[key]?.trim() || null;

export function paddleEnv(): "sandbox" | "production" {
  return env("PADDLE_ENV") === "production" ? "production" : "sandbox";
}

/** The price id of a plan, paid monthly or yearly; null when it isn't set up. */
export function priceIdFor(plan: PaidPlanId, interval: BillingInterval): string | null {
  return env(`PADDLE_PRICE_${plan.toUpperCase()}_${interval === "year" ? "YEAR" : "MONTH"}`);
}

/** The plan and billing interval a Paddle price id stands for. */
export function planForPrice(
  priceId: string | null | undefined,
): { plan: PaidPlanId; interval: BillingInterval } | null {
  if (!priceId) return null;
  for (const plan of PAID_PLAN_IDS) {
    for (const interval of ["month", "year"] as const) {
      if (priceIdFor(plan, interval) === priceId) return { plan, interval };
    }
  }
  return null;
}

/** The price id of a credit pack; null when it isn't set up. */
export function packPriceId(pack: CreditPackId): string | null {
  return env(`PADDLE_PRICE_${pack.toUpperCase()}`);
}

/** The credits a Paddle price buys (a credit pack), or null for other prices. */
export function packCreditsForPrice(priceId: string | null | undefined): number | null {
  if (!priceId) return null;
  return CREDIT_PACKS.find((p) => packPriceId(p.id) === priceId)?.credits ?? null;
}

/** True when the credit packs can be bought (keys and both pack prices set). */
export function packsReady(): boolean {
  return (
    !!env("PADDLE_API_KEY") &&
    !!env("PADDLE_CLIENT_TOKEN") &&
    CREDIT_PACKS.every((p) => packPriceId(p.id))
  );
}

/** True when checkout can work: the API key and the client token and every price are set. */
export function paddleReady(): boolean {
  return (
    !!env("PADDLE_API_KEY") &&
    !!env("PADDLE_CLIENT_TOKEN") &&
    PAID_PLAN_IDS.every((p) => priceIdFor(p, "month") && priceIdFor(p, "year"))
  );
}

/** What the browser needs to open Paddle's checkout (the client token is safe to show). */
export function paddleClientConfig() {
  return { environment: paddleEnv(), token: env("PADDLE_CLIENT_TOKEN") };
}

export class PaddleError extends Error {}

/** Calls Paddle's API; returns its `data`. */
export async function paddleApi<T = unknown>(
  method: "GET" | "POST" | "PATCH",
  path: string,
  body?: unknown,
): Promise<T> {
  const key = env("PADDLE_API_KEY");
  if (!key) throw new PaddleError("Payments aren't set up yet.");
  const base =
    paddleEnv() === "production" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new PaddleError("Couldn't reach the payment service. Try again in a moment.");
  }
  const json = (await res.json().catch(() => null)) as {
    data?: T;
    error?: { code?: string; detail?: string };
  } | null;
  if (!res.ok || !json || json.data === undefined) {
    const detail = json?.error?.detail ?? `HTTP ${res.status}`;
    console.error(`[paddle] ${method} ${path} failed: ${json?.error?.code ?? ""} ${detail}`);
    throw new PaddleError("The payment service didn't accept that. Try again in a moment.");
  }
  return json.data;
}

/**
 * True when `header` (Paddle-Signature: "ts=…;h1=…") is Paddle's signature
 * of `body` with the webhook secret, made in the last five minutes.
 */
export function verifyPaddleSignature(
  body: string,
  header: string | null,
  secret: string,
  nowMs = Date.now(),
): boolean {
  if (!header) return false;
  let ts = "";
  const sigs: string[] = [];
  for (const part of header.split(";")) {
    const [k, v] = part.split("=", 2).map((x) => x?.trim() ?? "");
    if (k === "ts") ts = v;
    else if (k === "h1" && v) sigs.push(v);
  }
  if (!/^\d+$/.test(ts) || !sigs.length) return false;
  if (Math.abs(nowMs / 1000 - Number(ts)) > 5 * 60) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${ts}:${body}`).digest("hex"));
  return sigs.some((s) => {
    const got = Buffer.from(s);
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

export function webhookSecret(): string | null {
  return env("PADDLE_WEBHOOK_SECRET");
}

/** The parts of a Paddle transaction the app uses (credit packs). */
export type PaddleTransaction = {
  id: string;
  status?: string;
  custom_data?: Record<string, unknown> | null;
  items?: { price?: { id?: string } | null; quantity?: number }[] | null;
};

/** The parts of a Paddle adjustment the app uses (a refund of a pack). */
export type PaddleAdjustment = {
  id: string;
  action?: string;
  status?: string;
  transaction_id?: string;
  /** Set when the refunded payment was for a plan. */
  subscription_id?: string | null;
};

/** The parts of a Paddle subscription the app uses. */
export type PaddleSubscription = {
  id: string;
  status: string;
  customer_id?: string | null;
  custom_data?: Record<string, unknown> | null;
  items?: { price?: { id?: string } | null }[] | null;
  current_billing_period?: { ends_at?: string | null } | null;
  scheduled_change?: { action?: string | null; effective_at?: string | null } | null;
  updated_at?: string | null;
};
