// What each plan includes and what each AI action costs. Read from here and
// enforced by the server. A person's plan comes from their Paddle
// subscription (the subscriptions table, billing.server.ts); a team's is the
// better of its own and its owner's. Prices shown here are for display: what
// Paddle charges is set in Paddle.
//
// Credits (credits.server.ts): a plan gives monthlyCredits each billing month
// (they end with that month); credit packs last 12 months. AI actions spend
// credits (CREDIT_COSTS), given back if the action fails. 1 credit sells for
// about $0.10 and costs the app $0.05 or less, whatever it's spent on.

export type PlanId = "free" | "creator" | "pro";

export const PLAN_IDS: readonly PlanId[] = ["free", "creator", "pro"];
/** The plans people can pay for. */
export const PAID_PLAN_IDS = ["creator", "pro"] as const;
export type PaidPlanId = (typeof PAID_PLAN_IDS)[number];
export type BillingInterval = "month" | "year";

export type Plan = {
  label: string;
  /** One line under the plan's name. */
  tagline: string;
  /** US dollars a month, and a year, for display. */
  priceMonthly: number;
  priceYearly: number;
  /** Credits each billing month (yearly plans too: a month's worth each month). */
  monthlyCredits: number;
  /** Exports a month in a personal workspace. */
  personalExports: number;
  /** Exports a month for a team, shared by its members. */
  teamExports: number;
  /** People in a team, the owner included. */
  teamSeats: number;
  /** Exports carry the "Made with Stuccord" watermark (not for the app's owner). */
  watermark: boolean;
};

export const PLANS: Record<PlanId, Plan> = {
  free: {
    label: "Free",
    tagline: "Try the whole editor. No card.",
    priceMonthly: 0,
    priceYearly: 0,
    monthlyCredits: 40,
    personalExports: 5,
    teamExports: 5,
    teamSeats: 3,
    watermark: true,
  },
  creator: {
    label: "Creator",
    tagline: "For creators posting every week.",
    priceMonthly: 29,
    // A lower price for paying a year up front; never free time (paid first).
    priceYearly: 290,
    monthlyCredits: 300,
    personalExports: 100,
    teamExports: 100,
    teamSeats: 3,
    watermark: false,
  },
  pro: {
    label: "Pro",
    tagline: "For daily posting and small teams.",
    priceMonthly: 79,
    priceYearly: 790,
    monthlyCredits: 900,
    personalExports: 300,
    teamExports: 300,
    teamSeats: 5,
    watermark: false,
  },
};

/** What each AI action costs, in credits. */
export const CREDIT_COSTS = {
  /** The AI plans the edit (graphics, story, hook). */
  ai_edit: 5,
  /** One AI picture (story scene, cartoon). */
  picture: 1,
  /** One animated picture (a 5-second clip). */
  clip: 15,
  /** One AI music track. */
  music: 10,
  /** Studio voice, per started minute of recording. */
  studio_voice_minute: 3,
  /** AI voiceover, per started 1,000 characters. */
  ai_voice_1000_chars: 3,
} as const;
export type CreditAction = "ai_edit" | "picture" | "clip" | "music" | "studio_voice" | "ai_voice";

export const studioVoiceCredits = (seconds: number) =>
  Math.max(1, Math.ceil(seconds / 60)) * CREDIT_COSTS.studio_voice_minute;
export const aiVoiceCredits = (characters: number) =>
  Math.max(1, Math.ceil(characters / 1000)) * CREDIT_COSTS.ai_voice_1000_chars;

/** Credit packs (one-off purchases on Paddle; the credits last 12 months). */
export const CREDIT_PACKS = [
  { id: "pack_100", credits: 100, price: 12 },
  { id: "pack_500", credits: 500, price: 50 },
] as const;
export type CreditPackId = (typeof CREDIT_PACKS)[number]["id"];
export const CREDIT_PACK_IDS = CREDIT_PACKS.map((p) => p.id) as [CreditPackId, ...CreditPackId[]];
export const PACK_CREDITS_DAYS = 365;

export const isPlanId = (id: unknown): id is PlanId =>
  typeof id === "string" && (PLAN_IDS as readonly string[]).includes(id);

/** The better of two plans (a team gets its own plan or its owner's, whichever is higher). */
export function betterPlan(a: PlanId, b: PlanId): PlanId {
  return PLAN_IDS.indexOf(a) >= PLAN_IDS.indexOf(b) ? a : b;
}

/**
 * True when moving from one paid plan to another is an upgrade: a bigger plan,
 * or the same plan paid yearly instead of monthly. An upgrade is charged now
 * for the days left (with extra credits for those days); a downgrade starts at
 * the next bill, with no refund for the current one.
 */
export function isUpgrade(
  from: { plan: PlanId; interval: BillingInterval },
  to: { plan: PlanId; interval: BillingInterval },
): boolean {
  const a = PLAN_IDS.indexOf(from.plan);
  const b = PLAN_IDS.indexOf(to.plan);
  if (a !== b) return b > a;
  return from.interval === "month" && to.interval === "year";
}

export function planFor(id: string | null | undefined): Plan {
  return PLANS[(id ?? "free") as PlanId] ?? PLANS.free;
}

/**
 * The cap the app's owner gets (owner.server.ts): effectively no limit.
 * isUnlimited() tells the UI to say "Unlimited" instead of the number.
 */
export const UNLIMITED = 1_000_000;
export const isUnlimited = (cap: number) => cap >= UNLIMITED;

/** Teams one person can own. */
export const TEAMS_OWNED_LIMIT = 5;

export const TEAM_ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];

export const ROLE_LABEL: Record<TeamRole, string> = {
  owner: "Owner",
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

export const ROLE_HINT: Record<TeamRole, string> = {
  owner: "Everything, including deleting the team",
  admin: "Manages members and invites, and edits",
  editor: "Makes and edits projects, exports and posts",
  viewer: "Opens, watches and downloads",
};

/** Invite links stop working after this long. */
export const INVITE_DAYS = 7;

/** What a plan includes, in words (the Billing page and the landing page). */
export function planFeatures(plan: Plan): string[] {
  const c = plan.monthlyCredits;
  const clips = Math.floor(c / CREDIT_COSTS.clip);
  const edits = Math.floor(c / CREDIT_COSTS.ai_edit);
  return [
    `${c.toLocaleString("en")} credits a month`,
    `That's up to ${edits} AI edits, or ${clips} animated pictures, or ${c} AI pictures`,
    `${plan.personalExports} exports a month` +
      (plan.watermark ? ' (with a small "Made with Stuccord" mark)' : ", no watermark"),
    "Captions, sounds, music and noise removal on every video",
    `Teams of up to ${plan.teamSeats} people`,
    plan.priceMonthly ? "Buy extra credits any time" : "Upgrade or buy credits any time",
  ];
}

/** What each action costs, in words. */
export const CREDIT_PRICE_LIST: { what: string; credits: string }[] = [
  { what: "AI edit (graphics, story and hook)", credits: `${CREDIT_COSTS.ai_edit}` },
  { what: "AI picture", credits: `${CREDIT_COSTS.picture}` },
  { what: "Animated picture (5 s clip)", credits: `${CREDIT_COSTS.clip}` },
  { what: "AI music track", credits: `${CREDIT_COSTS.music}` },
  { what: "Studio voice", credits: `${CREDIT_COSTS.studio_voice_minute} a minute` },
  { what: "AI voiceover", credits: `${CREDIT_COSTS.ai_voice_1000_chars} per 1,000 characters` },
  { what: "Exports, captions, editing", credits: "free" },
];
