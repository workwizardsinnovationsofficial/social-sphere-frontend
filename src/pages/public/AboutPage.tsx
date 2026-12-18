import { Compass, Eye, Layers, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';

export function AboutPage() {
  return (
    <PublicLayout>
      <section className="border-b border-[var(--border-subtle)] py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <span className="inline-flex rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold uppercase">
            About SOCIAL SPHERE
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            Built to replace fragmented social tools with one disciplined workspace
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[var(--fg-muted)] sm:text-lg">
            SOCIAL SPHERE is a social media management platform designed around a simple belief: creators and marketing teams should spend their energy on ideas and conversations—not juggling nine browser tabs or pasting identical captions into different boxes.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 sm:px-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 sm:p-8">
            <Compass size={22} className="text-[var(--accent)]" />
            <h2 className="mt-4 text-xl font-bold">Our Mission</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              Give solo creators, agencies, and growing brands a clear workflow—connect accounts safely, shape one core message into native formats per network, schedule reliably, and answer every DM or comment without missing a beat.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 sm:p-8">
            <Eye size={22} className="text-[var(--accent)]" />
            <h2 className="mt-4 text-xl font-bold">Our Vision</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              A calm, trustworthy social operations layer where AI drafting, calendar planning, community messaging, and honest analytics live in one modular architecture ready for official platform APIs and MCPs.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 sm:p-8">
            <Layers size={22} className="text-[var(--accent)]" />
            <h2 className="mt-4 text-xl font-bold">What Makes It Useful</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              Instead of bloated enterprise clutter, SOCIAL SPHERE focuses on the five high-impact steps: Connect Accounts, Create Platform-Native Content, Review, Publish or Schedule, and Track Performance.
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 sm:p-8">
            <Shield size={22} className="text-[var(--accent)]" />
            <h2 className="mt-4 text-xl font-bold">Security-First Integration Model</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              We never ask for social account passwords. Workspace authentication is separated from social OAuth permissions, and v1 clearly labels all local demo simulations until backend APIs go live.
            </p>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-5xl px-4 text-center sm:px-6">
          <Link
            to="/contact"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[#1B1B1B]"
          >
            Contact the Team
          </Link>
        </div>
      </section>
    </PublicLayout>
  );
}
