// The terms of service. Keep them in step with what the app does and its
// limits (src/lib/plans.ts).

import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, SUPPORT_EMAIL } from "@/components/legal-page";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms — Stuccord Motion" }] }),
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="30 November 2026">
      <p>
        These terms apply when you use Stuccord, an online editor that turns your footage into
        edited videos. By creating an account you agree to them.
      </p>

      <section>
        <h2>Plans and payments</h2>
        <p>
          Stuccord has a free plan and paid plans (Creator and Pro). AI actions (AI edits,
          pictures, animated pictures, music, Studio voice and AI voiceovers) use credits; the
          Billing page shows what each one costs. Each plan gives credits every billing month (Free:
          every calendar month); they end with that month and don&rsquo;t carry over. Credits are
          taken when you start an action and given back if it fails. Extra credits bought as a
          credit pack last 12 months. Credits have no cash value and can&rsquo;t be transferred.
          Exports have their own monthly limit, shown on the Billing page. We work to keep the
          service running, but it&rsquo;s provided as it is, without guarantees of availability.
        </p>
        <p>
          Our order process is conducted by our online reseller Paddle.com. Paddle.com is the
          Merchant of Record for all our orders: Paddle takes the payment, handles tax and sends
          your receipts and invoices, under{" "}
          <a href="https://www.paddle.com/legal/checkout-buyer-terms" target="_blank" rel="noreferrer">
            Paddle&rsquo;s buyer terms
          </a>
          .
        </p>
        <ul>
          <li>Paid plans renew automatically each month or year until you cancel.</li>
          <li>
            Cancel any time from the Billing page (Manage subscription). Your plan stays until the
            end of the period you&rsquo;ve paid for, then you&rsquo;re back on the free plan.
          </li>
          <li>
            Changing plan takes effect at once; the difference for the rest of the period is charged
            or credited.
          </li>
          <li>
            If a renewal payment fails, Paddle tries again for a while; if it still can&rsquo;t take
            it, the subscription ends and you&rsquo;re back on the free plan.
          </li>
          <li>We&rsquo;ll tell you before a price you pay goes up.</li>
        </ul>
      </section>

      <section>
        <h2>Refunds</h2>
        <p>
          Your plan and its credits start as soon as you pay; there&rsquo;s no free trial. Once you
          start using the credits a payment gave you (for a plan or a credit pack), that payment
          isn&rsquo;t refunded. If you haven&rsquo;t used any of its credits, you can ask for a full
          refund within 14 days of paying; a refunded pack&rsquo;s or plan&rsquo;s credits are
          removed. You can cancel any time so you&rsquo;re not charged again. Write to us at{" "}
          {SUPPORT_EMAIL} or reply to your Paddle receipt; refunds go back to the card you paid
          with. This doesn&rsquo;t limit any refund rights the law gives you where you live.
        </p>
      </section>

      <section>
        <h2>Your content</h2>
        <p>
          You keep all rights to what you upload and make. You let us store and process it only to
          provide the service to you (see the <Link to="/privacy">Privacy policy</Link>). You must
          have the rights to everything you upload, including music and footage of other people.
        </p>
      </section>

      <section>
        <h2>AI features</h2>
        <ul>
          <li>AI suggestions (graphics, captions, pictures, voices) can be wrong. Check your video before you publish it; you&rsquo;re responsible for what you post.</li>
          <li>Only make a cartoon or AI picture of a real person if you are that person or have their permission.</li>
          <li>Don&rsquo;t use AI voices or pictures to impersonate anyone or to mislead people.</li>
        </ul>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>Don&rsquo;t use Stuccord to:</p>
        <ul>
          <li>upload or publish anything illegal, hateful, sexual content involving minors, or content that infringes someone else&rsquo;s rights;</li>
          <li>harass, threaten or deceive people;</li>
          <li>break, overload or get around the limits or security of the service.</li>
        </ul>
        <p>We may remove content or suspend accounts that break these rules.</p>
      </section>

      <section>
        <h2>Your account</h2>
        <p>
          Keep your sign-in details safe; you&rsquo;re responsible for activity on your account.
          You can delete your account at any time in Settings.
        </p>
      </section>

      <section>
        <h2>Liability</h2>
        <p>
          To the extent the law allows, Stuccord isn&rsquo;t liable for indirect losses, lost
          profits or lost data arising from use of the service. Keep your own copies of important
          footage.
        </p>
      </section>

      <section>
        <h2>Changes and contact</h2>
        <p>
          We may update these terms; the date above shows the latest version, and we&rsquo;ll tell
          you about important changes in the app. Questions:{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
