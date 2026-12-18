# Launch checklist

Everything Stuccord needs to go live, in the order to do it. The code is
ready; these are the accounts, keys and settings only you can set.

- **App and render worker**: two services on **Render** (`render.yaml`).
- **Database, sign-in and files**: **Supabase**.
- **Payments**: **Paddle** (merchant of record: it takes the money, handles
  tax and sends invoices).
- **AI**: Anthropic (Claude) plans the edit, ElevenLabs does speech-to-text,
  voices, sound effects and music, Higgsfield makes story pictures and
  animated clips (Google Gemini is an optional backup for pictures), and
  fal.ai cuts the speaker out where a graphic goes behind them.

Each AI feature switches itself off with a friendly message when its key is
missing or its account is out of credit (you get a bell alert), and works as
soon as the key or credit is added. No code changes needed.

## 1. Supabase (database, sign-in, files)

1. **Database updates**: Supabase, SQL Editor. Run every file in
   `supabase/migrations/` that hasn't been run yet, oldest first. Each is
   safe to run twice. The newest ones:
   - `20261127120000_noise_removal.sql`
   - `20261127130000_studio_voice.sql`
   - `20261130120000_subscriptions.sql` (paid plans)
   - `20261130130000_credits.sql` (credits)

   Not sure which ran? Database, Tables: if `subscriptions`, `billing_events`,
   `credit_grants` and `credit_spends` exist, the billing ones are in.
2. **Auth URLs**: Authentication, URL Configuration.
   - Site URL: your app's address (e.g. `https://stuccord-motion-studio-xteb.onrender.com`,
     or your own domain).
   - Redirect URLs: the same address followed by `/**`.
3. **Email**: Authentication, Emails, SMTP Settings. Supabase's built-in
   sender only sends a few emails an hour, so sign-ups will stall. Add your
   own sender (e.g. Resend or Postmark).
4. **Upload size**: Supabase Free allows files up to **50 MB** (under a
   minute of phone footage), and the app matches it (`VITE_MAX_UPLOAD_MB=50`).
   For launch, upgrade to **Pro**, raise Storage, Settings, "Upload file size
   limit" (e.g. 2 GB), then set `VITE_MAX_UPLOAD_MB` on Render to the same
   number in MB and redeploy the app.
5. **Old test user**: Authentication, Users. If `dev-user@stuccord.local` is
   there, delete it.

## 2. Paddle (payments)

Do it in **sandbox** first (test cards, no real money), then repeat in
**production**. Sandbox and production have separate keys, products and
webhooks.

1. **Production account**: sign up at paddle.com and complete their review.
   They check your website, so the landing page, pricing, `/terms` and
   `/privacy` must be live, and `support@stuccord.com` must answer.
2. **Products** (Catalog, Products), and copy each price id (`pri_...`):
   - Creator: $29 a month, and $290 a year.
   - Pro: $79 a month, and $790 a year.
   - Credit packs (one-off): 100 credits for $12, 500 credits for $50.
3. **Keys** (Developer tools, Authentication): an API key and a client-side
   token.
4. **Webhook** (Developer tools, Notifications): destination
   `https://<your app>/api/public/paddle-webhook`, events `subscription.*`,
   `transaction.completed` and `adjustment.*`. Copy its secret.
5. **Default payment link** (Checkout settings): your app's address.
6. Put them all on Render (section 3), with `PADDLE_ENV=sandbox` or
   `production` to match. Until every key is set, the Billing page shows the
   plans with "Opening soon".
7. **Test**: buy a plan and a pack with a Paddle test card in sandbox. Check
   the credits appear on the Billing page, then cancel and refund in Paddle
   and check they're taken back.

Plans (`src/lib/plans.ts`): Free gets 40 credits a month and 5 exports with
a watermark; Creator 300 credits and 100 exports; Pro 900 credits and 300
exports. Costs: AI edit 5 credits, picture 1, animated clip 15, music 10,
Studio voice 3 a minute, AI voice 3 per 1,000 characters. There are no free
trials. Refunds: none once a payment's credits are used; unused payments can
be refunded within 14 days. The owner account (`OWNER_USER_IDS`, or the
default in `src/lib/owner.server.ts`) has no limits.

## 3. Keys on Render

Render dashboard, each service, **Environment**. `render.yaml` lists every
key.

**App (`stuccord-motion-studio`)**

| Key | Needed for | Where to get it |
|---|---|---|
| `SUPABASE_URL`, `VITE_SUPABASE_URL` | everything | Supabase, Project Settings, API |
| `SUPABASE_SERVICE_ROLE_KEY` | everything (server only) | same page, service_role (secret) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | everything | same page, anon / publishable |
| `PUBLIC_APP_URL` | links in emails and posts, the link-preview picture | your app's address, no trailing `/` |
| `RENDER_WORKER_URL` | exports, captions, auto edit | the worker's address + `/jobs` |
| `RENDER_WORKER_SECRET` | the same | any long random string, **the same on both services** |
| `ANTHROPIC_API_KEY` | planning the edit | console.anthropic.com (add credit under Billing) |
| `HF_API_KEY_ID`, `HF_API_KEY_SECRET` | story pictures, speaker cartoon, animated clips | console.higgsfield.ai, Model APIs (**add funds** to the API balance) |
| `GEMINI_API_KEY`, `IMAGE_PROVIDER` | backup picture maker (optional) | aistudio.google.com (turn on billing); `IMAGE_PROVIDER=gemini` forces it |
| `PADDLE_ENV`, `PADDLE_API_KEY`, `PADDLE_CLIENT_TOKEN`, `PADDLE_WEBHOOK_SECRET` | payments | Paddle (section 2) |
| `PADDLE_PRICE_CREATOR_MONTH`, `_CREATOR_YEAR`, `_PRO_MONTH`, `_PRO_YEAR`, `_PACK_100`, `_PACK_500` | payments | Paddle price ids |
| `VITE_MAX_UPLOAD_MB` | upload limit | matches Supabase's limit |
| `OWNER_USER_IDS` | accounts with no limits (optional) | Supabase user ids, comma-separated |
| `PUBLISHING_TOKEN_KEY` | posting to YouTube / TikTok / Instagram | 32 random bytes as base64 (optional) |
| `YOUTUBE_*`, `TIKTOK_*`, `INSTAGRAM_*` | each platform's posting | its developer console (optional) |
| `SENTRY_DSN`, `VITE_SENTRY_DSN` | crash reports (strongly recommended) | sentry.io, a React project, Client Keys; the same value in both |

Leave `ENABLE_DEV_MOCK_AUTH=false` and `NODE_ENV=production` as they are.

**Worker (`stuccord-render-worker`)**

| Key | Needed for | Where to get it |
|---|---|---|
| `RENDER_WORKER_SECRET` | everything | the same value as the app's |
| `ELEVENLABS_API_KEY` | captions, AI voices, Studio voice, sound effects, music | elevenlabs.io, API Keys (a plan with credits) |
| `FAL_KEY` | the clean cut-out behind the speaker (Pixelcut, SAM) | fal.ai, Keys (add credit). Without it the cut-out is rougher |
| `ANTHROPIC_API_KEY` | hook lines | the same key as the app's |
| `PUBLIC_APP_URL` | scheduled posts | your app's address |
| `SENTRY_DSN` | crash reports | the same DSN as the app's |

After changing keys: **Manual Deploy, Deploy latest commit** on each service
(the app reads `VITE_` keys when it's built).

## 4. Render plans

- **Worker**: draws graphics with a headless browser and ffmpeg. Use
  **Standard (2 GB) or higher**; Starter runs out of memory.
- **App**: Starter or higher. Free instances sleep (slow first load).

## 5. Before you announce it

- **Legal**: have `/terms` (incl. the 14-day refund rule) and `/privacy`
  checked for your country, and add your company details if you have one.
- **Support email**: `support@stuccord.com` is on the site, Billing page and
  legal pages, and Paddle needs it. Make sure it receives mail, or change
  `SUPPORT_EMAIL` in `src/components/legal-page.tsx` and the addresses in
  `src/routes/index.tsx` and `src/routes/_authenticated/billing.tsx`.
- **Budgets**: set a monthly spending alert on Anthropic, ElevenLabs,
  Higgsfield and fal.ai.
- **Beta tag**: the landing page footer says "Beta"; remove it if you don't
  want it.
- **Own domain** (optional): add it in Render, then update Supabase's Site
  URL and redirect URLs, `PUBLIC_APP_URL`, the Paddle webhook and each
  publishing app's redirect address.

## 6. Smoke test after deploying

Do this on the live site, not from your computer (a local app can't receive
the worker's replies).

1. Sign up with a real email, confirm it, sign in. The welcome steps show
   once.
2. New project; upload a talking clip over 50 MB (checks the upload limit
   and that uploads resume after a dropped connection).
3. **Auto edit** with a script: captions, B-roll graphics, story pictures
   and an animated clip, sounds, music and a colour look appear. Credits go
   down on the Billing page.
4. Editor: change the LUT, turn on noise removal and Studio voice, add one
   of your own pictures. The preview matches.
5. **Export** and download. Check: no halo round the speaker, graphics
   behind the speaker where planned, sound in sync, video plays to the end,
   and a "Made with Stuccord" watermark on a free account (none on a paid
   one).
6. Buy a plan and a pack (section 2, step 7).
7. Share the site's link in a chat app: the preview shows the Stuccord
   picture.
8. Optional: post to a connected YouTube, TikTok or Instagram account.
