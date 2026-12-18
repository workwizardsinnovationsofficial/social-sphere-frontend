import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function TermsPage() {
  return (
    <PublicLayout>
      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-3xl px-6 sm:px-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)] transition hover:text-[var(--fg-ink)]"
          >
            <ArrowLeft size={14} /> Back to Home
          </Link>

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">Last updated: December 2026</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--fg-muted)]">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">1. Acceptance of Terms</h2>
              <p>
                By accessing or using SOCIAL SPHERE, you agree to be bound by these Terms &amp;
                Conditions. If you are using the workspace on behalf of an organization or brand,
                you represent that you have authority to bind that entity.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">
                2. Workspace Accounts &amp; Channel Permissions
              </h2>
              <p>
                You are responsible for maintaining the security of your workspace credentials and
                managing OAuth permissions granted to connected social platforms. You may revoke
                channel access at any time from the Connects page.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">
                3. Content &amp; Publishing Guidelines
              </h2>
              <p>
                You retain ownership of all media, captions, and drafts created in SOCIAL SPHERE.
                You agree to comply with the community guidelines and API policies of each connected
                social network when publishing or scheduling posts.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">
                4. Subscriptions &amp; Billing
              </h2>
              <p>
                Paid plans (Pro and Business) renew monthly or annually depending on your selected
                billing cycle. You can switch tiers or cancel your subscription at any time from
                Plans &amp; Billing.
              </p>
            </section>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
