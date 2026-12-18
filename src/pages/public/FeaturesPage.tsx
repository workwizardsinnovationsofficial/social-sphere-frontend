import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Link2,
  MessageSquare,
  MessagesSquare,
  PenSquare,
  ShieldCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';

const FEATURE_BLOCKS = [
  {
    icon: PenSquare,
    title: '5-Step AI Content Studio',
    summary:
      'Upload and validate media, define campaign objective and brand voice, generate tailored content per network, edit side-by-side with live character limits, and publish or stage for approval.',
    route: '/app/posting',
  },
  {
    icon: CalendarDays,
    title: 'Multi-View Scheduling Calendar',
    summary:
      'Switch cleanly between Month, Week, and Day views. Click any date to schedule posts with timezone selection, platform filters, and demo dispatch simulation.',
    route: '/app/scheduling',
  },
  {
    icon: MessageSquare,
    title: 'Unified DM Inbox & Keyword Rules',
    summary:
      'Filter direct messages across Instagram, WhatsApp, Facebook, LinkedIn, and X. Assign threads, manage customer notes, and test keyword auto-reply rules.',
    route: '/app/dms',
  },
  {
    icon: MessagesSquare,
    title: 'Unified Comment Moderation',
    summary:
      'Review unread, unanswered, and replied comments across 6 networks with instant platform switching and local template reply suggestions.',
    route: '/app/comments',
  },
  {
    icon: Link2,
    title: 'Granular Account Connects',
    summary:
      'Manage 9 social channels with independent Publishing, Messaging, and Comment toggles—plus clear permission previews without ever collecting social passwords.',
    route: '/app/connects',
  },
  {
    icon: BarChart3,
    title: 'Dashboard & Publishing History',
    summary:
      'Inspect date-range-reactive charts for followers, engagement, reach, and impressions alongside a complete per-platform publishing job log with one-click retry.',
    route: '/app/dashboard',
  },
];

export function FeaturesPage() {
  return (
    <PublicLayout>
      <section className="border-b border-[var(--border-subtle)] py-14 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold uppercase">
            Platform Capabilities
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
            Every workflow your social team needs in one calm workspace
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[var(--fg-muted)]">
            Explore how SOCIAL SPHERE unifies creation, scheduling, community management, and analytics in a strict, distraction-free interface.
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="grid w-full gap-6 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-3 lg:px-10">
          {FEATURE_BLOCKS.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6"
              >
                <div>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)] text-[#1B1B1B]">
                    <Icon size={20} />
                  </span>
                  <h2 className="mt-4 text-lg font-bold">{feat.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                    {feat.summary}
                  </p>
                </div>
                <Link
                  to={feat.route}
                  className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--fg-ink)] underline underline-offset-4"
                >
                  Open module in demo <ArrowRight size={15} />
                </Link>
              </div>
            );
          })}
        </div>

        <div className="mt-12 w-full px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--border-strong)] bg-[#1B1B1B] p-6 text-[#F4F1E9] sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-3">
              <ShieldCheck size={24} className="mt-0.5 shrink-0 text-[#7FB23A]" />
              <div>
                <h3 className="text-lg font-bold">Ready to test the full interactive workspace?</h3>
                <p className="mt-1 text-sm text-[rgba(244, 241, 233,0.72)]">
                  Sign in with one click using the pre-configured demo account or create a local profile.
                </p>
              </div>
            </div>
            <Link
              to="/login"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#7FB23A] px-5 text-sm font-semibold text-[#1B1B1B]"
            >
              Try Demo Workspace
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
