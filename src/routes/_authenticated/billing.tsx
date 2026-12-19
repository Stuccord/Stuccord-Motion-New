import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Card } from "@/components/ui/card";
import { Check, CreditCard, Loader2, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { listAllowances } from "@/lib/teams.functions";
import {
  buyCredits,
  changePlan,
  getBilling,
  manageSubscription,
  startCheckout,
} from "@/lib/billing.functions";
import { openCheckout } from "@/lib/paddle-checkout";
import { confirmDialog } from "@/components/confirm-dialog";
import {
  CREDIT_PACKS,
  CREDIT_PRICE_LIST,
  PACK_CREDITS_DAYS,
  PLANS,
  PLAN_IDS,
  isUnlimited,
  isUpgrade,
  planFeatures,
  type BillingInterval,
  type CreditPackId,
  type PaidPlanId,
  type PlanId,
} from "@/lib/plans";

export const Route = createFileRoute("/_authenticated/billing")({
  head: () => ({ meta: [{ title: "Billing — Stuccord Motion" }] }),
  component: BillingPage,
});

function nextResetLabel() {
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return next.toLocaleDateString(undefined, { month: "long", day: "numeric" });
}

/**
 * Paddle's own links land here as /billing?_ptxn=txn_… (its "default payment
 * link"): e.g. its email asking to pay a renewal that failed or to update a
 * card. Opens Paddle's checkout for that transaction once, then takes the
 * code out of the address so a refresh doesn't open it again.
 */
function usePaddleLink() {
  const qc = useQueryClient();
  const billing = useBilling();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || !billing.data) return;
    const url = new URL(window.location.href);
    const txn = url.searchParams.get("_ptxn");
    if (!txn) return;
    done.current = true;
    url.searchParams.delete("_ptxn");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    if (!/^txn_[a-z0-9]{10,40}$/.test(txn)) {
      toast.error("That payment link isn't valid. Open it again from the email.");
      return;
    }
    const { token, environment } = billing.data.paddle;
    if (!token) {
      toast.error("Payments aren't set up yet.");
      return;
    }
    openCheckout({ transactionId: txn, token, environment })
      .then(async (paid) => {
        if (!paid) return;
        toast.success("Thanks, that's done. Your plan is up to date.");
        await qc.invalidateQueries();
      })
      .catch((e) =>
        toast.error(e instanceof Error ? e.message : "Couldn't open the payment form."),
      );
  }, [billing.data, qc]);
}

function BillingPage() {
  usePaddleLink();
  // Your own allowance (personal projects) and each team's (its projects).
  const fetchAllowances = useServerFn(listAllowances);
  const { data: allowances, isLoading } = useQuery({
    queryKey: ["usage-stats", "allowances"],
    queryFn: () => fetchAllowances(),
  });
  const data = allowances && {
    rendersThisMonth: allowances.personal.used,
    renderCap: allowances.personal.cap,
  };

  const used = data?.rendersThisMonth ?? 0;
  const cap = data?.renderCap ?? 5;
  const pct = Math.min(100, Math.round((used / cap) * 100));
  const left = Math.max(0, cap - used);

  return (
    <AppShell title="Billing" subtitle="Your plan and how much of it you've used this month.">
      <Card className="bg-brand text-white p-6 sm:p-8 mb-6 relative overflow-hidden rounded-[28px] border-0 shadow-[0_30px_60px_-34px_rgba(255,45,135,0.55)]">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 -top-24 h-72 w-72 animate-blob-a rounded-full bg-white/25 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-80 w-80 animate-blob-b rounded-full bg-[#5ab8ff]/35 blur-3xl" />
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:22px_22px] opacity-40" />
        </div>
        <div className="relative">
          <Badge
            variant="outline"
            className="border-white/40 text-white text-[10px] uppercase tracking-wider mb-2"
          >
            Current plan
          </Badge>
          <div className="caps-label text-3xl sm:text-4xl">
            {allowances?.personal.plan ?? "Free"}
          </div>
          <div className="text-sm text-white/85 mt-1">
            {isLoading ? (
              "Loading your usage…"
            ) : (
              <>
                <span className="tabular-nums font-medium text-white">{used}</span>
                {isUnlimited(cap) ? (
                  <> personal exports this month · no limit on your account</>
                ) : (
                  <>
                    {" "}
                    of {cap} personal exports used this month · {left} left · resets{" "}
                    {nextResetLabel()}
                  </>
                )}
              </>
            )}
          </div>
          <div className="mt-3 max-w-sm">
            <Progress value={pct} className="h-1.5 bg-white/25 [&>div]:bg-white" />
          </div>
          <PlanStatus />
          <CreditsLine />
        </div>
      </Card>

      {(allowances?.teams.length ?? 0) > 0 && (
        <Card className="p-6 mb-6" data-team-allowances>
          <div className="caps-label text-sm">Teams</div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Exports of a team&apos;s projects use the team&apos;s allowance, shared by everyone in
            it, not your own.
          </p>
          <div className="mt-4 space-y-3">
            {allowances!.teams.map((t) => (
              <div key={t.team!.id}>
                <div className="flex items-baseline justify-between text-[13px]">
                  <span className="font-medium">{t.team!.name}</span>
                  <span className="text-muted-foreground tabular-nums">
                    {t.used} of {t.cap} exports · {t.plan} plan
                  </span>
                </div>
                <Progress
                  value={Math.min(100, Math.round((t.used / t.cap) * 100))}
                  className="h-1.5 mt-1.5"
                />
              </div>
            ))}
          </div>
        </Card>
      )}

      <PlanPicker />
      <CreditPacks />

      <p className="mt-6 text-xs text-muted-foreground leading-relaxed">
        Limits reset on the 1st of each month. Exports that fail don&apos;t count. Payments, tax and
        invoices are handled by Paddle, our reseller. Questions?{" "}
        <a className="underline" href="mailto:support@stuccord.com?subject=Billing">
          <Mail className="inline w-3 h-3" /> support@stuccord.com
        </a>
      </p>
    </AppShell>
  );
}

function useBilling() {
  const fetchBilling = useServerFn(getBilling);
  return useQuery({ queryKey: ["billing"], queryFn: () => fetchBilling() });
}

function dateLabel(iso: string | null | undefined) {
  return iso
    ? new Date(iso).toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;
}

/** Renewal, cancellation or a failed payment, under the current plan. */
function PlanStatus() {
  const { data } = useBilling();
  const sub = data?.subscription;
  if (!sub) return null;
  const every = sub.interval === "year" ? "yearly" : "monthly";
  return (
    <p className="mt-3 text-xs text-white/85" data-plan-status>
      {sub.pastDue
        ? "Your last payment didn't go through. Paddle will try again; update your card under Manage subscription."
        : sub.endsAt
          ? `Cancelled: your plan stays until ${dateLabel(sub.endsAt)}, then you're back on Free.`
          : `Billed ${every}${sub.renewsAt ? ` · renews ${dateLabel(sub.renewsAt)}` : ""}.`}
    </p>
  );
}

/** The plans side by side: start one, switch between them, or manage the subscription. */
function PlanPicker() {
  const qc = useQueryClient();
  const billing = useBilling();
  const checkout = useServerFn(startCheckout);
  const change = useServerFn(changePlan);
  const manage = useServerFn(manageSubscription);
  const fetchBilling = useServerFn(getBilling);
  const [chosenInterval, setChosenInterval] = useState<BillingInterval | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const data = billing.data;
  const current: PlanId = data?.plan ?? "free";
  const currentInterval = data?.subscription?.interval ?? null;
  const interval: BillingInterval = chosenInterval ?? currentInterval ?? "month";

  /** After paying, waits (up to a minute) for Paddle to confirm, then shows the new plan. */
  async function waitForPlan(from: PlanId): Promise<boolean> {
    for (let i = 0; i < 30; i++) {
      const next = await fetchBilling();
      if (next.plan !== from) {
        await qc.invalidateQueries();
        return true;
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    await qc.invalidateQueries();
    return false;
  }

  async function choose(plan: PaidPlanId) {
    if (!data) return;
    setBusy(plan);
    try {
      const p = PLANS[plan];
      if (current === "free") {
        const tx = await checkout({ data: { plan, interval } });
        const paid = await openCheckout({
          transactionId: tx.transactionId,
          token: data.paddle.token ?? "",
          environment: data.paddle.environment,
          email: tx.knownCustomer ? null : data.email,
        });
        if (!paid) return;
        toast.success(`Payment received. Switching you to ${p.label}…`);
        if (await waitForPlan(current)) toast.success(`You're on ${p.label}.`);
        else toast.message("Your plan will switch in a minute or two. Refresh this page soon.");
      } else {
        const price =
          interval === "year" ? `$${p.priceYearly} a year` : `$${p.priceMonthly} a month`;
        const up = isUpgrade(
          { plan: current, interval: currentInterval ?? "month" },
          { plan, interval },
        );
        const ok = await confirmDialog({
          title: `Switch to ${p.label}?`,
          description: up
            ? `You'll pay ${price} from now on. Today your saved card is charged the difference for the days left in this billing period, and you get extra credits for those days.`
            : `Your plan changes now, and ${price} starts at your next bill. There's no refund for the period you've paid for, and you keep this month's credits.`,
          confirmLabel: `Switch to ${p.label}`,
        });
        if (!ok) return;
        await change({ data: { plan, interval } });
        await qc.invalidateQueries();
        toast.success(`You're on ${p.label}.`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  }

  async function openManage() {
    setBusy("manage");
    try {
      const { url } = await manage();
      window.open(url, "_blank", "noopener");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't open the subscription page.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mb-2" data-plan-picker>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
        <div>
          <div className="caps-label text-sm">Plans</div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Cancel any time; your plan runs to the end of what you&apos;ve paid for.
          </p>
        </div>
        <div className="inline-flex rounded-md border border-border p-0.5 text-xs" role="group">
          {(["month", "year"] as const).map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={interval === i}
              onClick={() => setChosenInterval(i)}
              className={
                "rounded px-3 py-1.5 transition " +
                (interval === i ? "bg-primary text-primary-foreground" : "text-muted-foreground")
              }
            >
              {i === "month" ? "Monthly" : "Yearly"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_IDS.map((id) => {
          const p = PLANS[id];
          const isCurrent = id === current && (id === "free" || currentInterval === interval);
          const price = interval === "year" ? p.priceYearly : p.priceMonthly;
          let action: React.ReactNode = null;
          if (data?.owner) {
            action = null;
          } else if (isCurrent) {
            action = (
              <Button size="sm" variant="outline" disabled className="w-full">
                Your plan
              </Button>
            );
          } else if (id !== "free") {
            const label =
              current === "free"
                ? `Choose ${p.label}`
                : current === id
                  ? `Switch to ${interval === "year" ? "yearly" : "monthly"}`
                  : `Switch to ${p.label}`;
            action = (
              <Button
                size="sm"
                className="w-full"
                disabled={!data?.ready || busy !== null}
                onClick={() => void choose(id)}
              >
                {busy === id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {data && !data.ready ? "Opening soon" : label}
              </Button>
            );
          }
          return (
            <Card
              key={id}
              className={
                "p-6 flex flex-col " + (id === current ? "border-primary/60" : "border-border")
              }
              data-plan={id}
            >
              <div className="flex items-center justify-between">
                <div className="caps-label text-sm">{p.label}</div>
                {id === current && !data?.owner && (
                  <Badge className="text-[10px]" variant="outline">
                    Current
                  </Badge>
                )}
              </div>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tabular-nums">${price}</span>
                {price > 0 && (
                  <span className="text-xs text-muted-foreground">
                    / {interval === "year" ? "year" : "month"}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-1">{p.tagline}</p>
              <ul className="mt-4 space-y-2 flex-1">
                {planFeatures(p).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-[13px]">
                    <Check className="w-3.5 h-3.5 text-emerald-600 mt-1 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              {action && <div className="mt-5">{action}</div>}
            </Card>
          );
        })}
      </div>

      {data?.owner && (
        <p className="mt-3 text-xs text-muted-foreground">
          Your account is the app owner&apos;s: it has no limits and never pays.
        </p>
      )}
      {data?.subscription && (
        <div className="mt-4">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void openManage()}
            disabled={busy !== null}
          >
            {busy === "manage" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CreditCard className="w-3.5 h-3.5" />
            )}
            Manage subscription (card, invoices, cancel)
          </Button>
        </div>
      )}
    </section>
  );
}

/** Your credits now, under the plan. */
function CreditsLine() {
  const { data } = useBilling();
  if (!data) return null;
  const c = data.credits;
  return (
    <div className="mt-4 text-sm text-white/85" data-credits>
      {c.unlimited ? (
        "Credits: no limit on your account"
      ) : (
        <>
          <span className="text-2xl font-semibold tabular-nums text-white">
            {c.balance.toLocaleString()}
          </span>{" "}
          credits · {PLANS[data.plan].monthlyCredits.toLocaleString()} come with your plan each
          month
        </>
      )}
    </div>
  );
}

/** Buy extra credits, and what each action costs. */
function CreditPacks() {
  const qc = useQueryClient();
  const billing = useBilling();
  const buy = useServerFn(buyCredits);
  const fetchBilling = useServerFn(getBilling);
  const [busy, setBusy] = useState<CreditPackId | null>(null);
  const data = billing.data;

  async function choose(pack: CreditPackId) {
    if (!data) return;
    setBusy(pack);
    try {
      const before = data.credits.balance;
      const tx = await buy({ data: { pack } });
      const paid = await openCheckout({
        transactionId: tx.transactionId,
        token: data.paddle.token ?? "",
        environment: data.paddle.environment,
        email: tx.knownCustomer ? null : data.email,
      });
      if (!paid) return;
      toast.success("Payment received. Adding your credits…");
      for (let i = 0; i < 30; i++) {
        const next = await fetchBilling();
        if (next.credits.balance > before) break;
        await new Promise((r) => setTimeout(r, 2000));
      }
      await qc.invalidateQueries();
      toast.success("Your credits are in.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="mt-6 grid gap-4 lg:grid-cols-[1fr_1fr]" data-credit-packs>
      <Card className="p-6">
        <div className="caps-label text-sm">Extra credits</div>
        <p className="text-xs text-muted-foreground mt-0.5">
          On any plan, Free included. Pack credits last {Math.round(PACK_CREDITS_DAYS / 30)} months;
          your plan&apos;s monthly credits are used first.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CREDIT_PACKS.map((p) => (
            <div key={p.id} className="rounded-lg border border-border p-4" data-pack={p.id}>
              <div className="text-2xl font-semibold tabular-nums">
                {p.credits.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground">credits for ${p.price}</div>
              {!data?.owner && (
                <Button
                  size="sm"
                  className="w-full mt-3"
                  disabled={!data?.packsReady || busy !== null}
                  onClick={() => void choose(p.id)}
                >
                  {busy === p.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {data && !data.packsReady ? "Opening soon" : `Buy for $${p.price}`}
                </Button>
              )}
            </div>
          ))}
        </div>
      </Card>
      <Card className="p-6">
        <div className="caps-label text-sm">What uses credits</div>
        <p className="text-xs text-muted-foreground mt-0.5">
          Taken when you start an action; given back if it fails.
        </p>
        <ul className="mt-4 divide-y divide-border text-[13px]">
          {CREDIT_PRICE_LIST.map((row) => (
            <li key={row.what} className="flex items-baseline justify-between gap-3 py-1.5">
              <span>{row.what}</span>
              <span className="tabular-nums text-muted-foreground shrink-0">
                {row.credits === "free" ? "free" : `${row.credits} credits`}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
