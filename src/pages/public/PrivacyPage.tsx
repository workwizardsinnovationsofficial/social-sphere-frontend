import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function PrivacyPage() {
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

          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Privacy Policy</h1>
          <p className="mt-2 text-xs text-[var(--fg-muted)]">Last updated: December 2026</p>

          <div className="mt-8 space-y-6 text-sm leading-relaxed text-[var(--fg-muted)]">
            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">1. Information We Collect</h2>
              <p>
                SOCIAL SPHERE collects the profile details you provide (such as your name, email
                address, brand name, and language preference) as well as workspace drafts, schedules,
                and connected channel metadata needed to operate the platform.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">
                2. How We Use Your Data
              </h2>
              <p>
                Your information is used solely to deliver multi-platform publishing, timezone
                scheduling, unified inbox management, and analytics reporting. We do not sell your
                personal data or social content to third parties.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">
                3. Security &amp; Local Storage
              </h2>
              <p>
                Channel connections rely on scoped permissions rather than storing social account
                passwords. Local demo preferences and session state are stored securely in your
                browser and can be cleared at any time in Settings.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="text-base font-bold text-[var(--fg-ink)]">4. Contact Us</h2>
              <p>
                If you have questions about this Privacy Policy or your workspace data, contact our
                team at{' '}
                <a
                  href="mailto:hello@socialsphere.com"
                  className="font-semibold text-[var(--fg-ink)] underline"
                >
                  hello@socialsphere.com
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
