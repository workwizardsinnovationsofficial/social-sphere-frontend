import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Mail,
  MapPin,
  MessagesSquare,
  PenTool,
  Phone,
  Plus,
  Send,
  TrendingUp,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import aboutWorkspaceImg from '../../assets/about-workspace.jpg';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { PLATFORM_LABELS, PlatformIcon } from '../../components/ui/PlatformIcon';
import { SphereVisual } from '../../components/ui/SphereVisual';
import { TrustedUsers } from '../../components/ui/TrustedUsers';
import { SUBSCRIPTION_PLANS } from '../../data/demoPlans';
import { useToastStore } from '../../store/toastStore';
import type { SocialPlatform } from '../../types';

const PLATFORMS: SocialPlatform[] = [
  'instagram',
  'facebook',
  'whatsapp',
  'linkedin',
  'x',
  'youtube',
  'telegram',
  'snapchat',
  'pinterest',
];

const FAQS = [
  {
    q: 'How does SOCIAL SPHERE connect to my social channels?',
    a: 'Each network connects through official OAuth authorization with granular permission controls for publishing, direct messages, and comment management—never asking for your social passwords.',
  },
  {
    q: 'Does the AI Content Studio duplicate the same caption everywhere?',
    a: 'No. Every platform receives tailored formatting—hashtags and CTA for Instagram, community tone for Facebook, business context for LinkedIn, 280-character precision for X, titles and tags for YouTube, and Pin structure for Pinterest.',
  },
  {
    q: 'Can I schedule posts across different timezones and review them first?',
    a: 'Yes. You can compose directly on Month, Week, or Day calendar views, set timezone-aware delivery windows, and review every platform adaptation before publishing.',
  },
  {
    q: 'How do teams manage comments and direct messages?',
    a: 'All incoming DMs and comments flow into one unified inbox with keyword automation triggers, quick-reply templates, and customer notes.',
  },
];

const contactSchema = z.object({
  name: z.string().min(2, 'Please enter at least 2 characters for your name.'),
  email: z.string().email('Please enter a valid email address.'),
  subject: z.string().min(3, 'Subject must be at least 3 characters.'),
  message: z.string().min(10, 'Message must be at least 10 characters.'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

function AnimatedPrice({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const currentRef = useRef(value);

  useEffect(() => {
    const start = currentRef.current;
    if (start === value) return;
    const diff = Math.abs(value - start);
    const stepMs = Math.max(18, Math.min(45, Math.floor(320 / diff)));
    const timer = window.setInterval(() => {
      currentRef.current =
        currentRef.current < value ? currentRef.current + 1 : currentRef.current - 1;
      setDisplay(currentRef.current);
      if (currentRef.current === value) {
        window.clearInterval(timer);
      }
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [value]);

  return <span className="tabular-nums">{display}</span>;
}

function MobileCardDeck({
  cards,
}: {
  cards: {
    key: string;
    title: string;
    desc: string;
    bottomPreview: ReactNode;
  }[];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToCard = (nextIdx: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const targetChild = container.children[nextIdx] as HTMLElement | undefined;
    if (!targetChild) return;
    container.scrollTo({
      left: targetChild.offsetLeft,
      behavior: 'smooth',
    });
  };

  return (
    <div
      ref={scrollRef}
      className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {cards.map((card, idx) => {
        const nextIdx = (idx + 1) % cards.length;
        return (
          <div
            key={card.key}
            className="w-[82%] shrink-0 snap-start rounded-[26px] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1.5 shadow-sm"
          >
            <div className="flex min-h-[255px] flex-col justify-between rounded-[20px] bg-[var(--surface-muted)] p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-bold leading-snug text-[var(--fg-ink)]">
                    {card.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => scrollToCard(nextIdx)}
                    aria-label={`Next: ${cards[nextIdx].title}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
                  >
                    <ArrowRight size={18} />
                  </button>
                </div>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  {card.desc}
                </p>
              </div>

              <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                {card.bottomPreview}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SlideFromRight({
  children,
  delayMs = 0,
  className = '',
}: {
  children: ReactNode;
  delayMs?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'translate-x-0 opacity-100' : 'translate-x-16 opacity-0'
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function LandingPage() {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [submittedData, setSubmittedData] = useState<ContactFormValues | null>(null);
  const [activePlatformTip, setActivePlatformTip] = useState<(typeof PLATFORMS)[number] | null>(null);
  const addToast = useToastStore((s) => s.addToast);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    mode: 'onTouched',
  });

  const onContactSubmit = (values: ContactFormValues) => {
    setSubmittedData(values);
    addToast({
      title: 'Message sent',
      description: 'Thank you for reaching out. Our team will get back to you shortly.',
      variant: 'success',
    });
    reset();
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <PublicLayout>
      {/* Home / Hero */}
      <section id="home" className="scroll-mt-20 border-b border-[var(--border-subtle)] pt-3 pb-6 sm:pt-8 sm:pb-20 lg:pt-8 lg:pb-24">
        <div className="grid w-full grid-cols-2 items-start gap-2 px-3 sm:items-center sm:gap-12 sm:px-10 lg:grid-cols-2 lg:gap-16 lg:px-14">
          <div className="min-w-0 space-y-2 sm:space-y-7">
            <h1 className="text-[1.05rem] leading-[1.12] font-bold tracking-tight text-[var(--fg-ink)] sm:text-6xl lg:text-7xl lg:leading-[1.05]">
              One idea. Every platform. Smarter social media.
            </h1>

            <p className="max-w-2xl text-[10px] leading-snug text-[var(--fg-muted)] sm:text-xl lg:text-[1.3rem]">
              Manage your social media, create platform-specific content, schedule posts and understand your performance from one simple workspace.
            </p>

            <div className="hidden flex-col gap-1.5 pt-0.5 sm:flex sm:flex-row sm:items-center sm:gap-3.5 sm:pt-2">
              <Link
                to="/register"
                className="group inline-flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-[var(--accent)] px-8 py-3.5 text-base font-semibold text-[#1B1B1B] transition hover:opacity-90"
              >
                Get Started{' '}
                <ArrowRight
                  size={19}
                  className="transition-transform duration-200 group-hover:-rotate-45"
                />
              </Link>
              <button
                type="button"
                onClick={() => scrollToSection('features')}
                className="inline-flex min-h-14 items-center justify-center rounded-xl border border-[var(--border-strong)] px-8 py-3.5 text-base font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
              >
                Explore Features
              </button>
            </div>

            <div className="hidden grid-cols-3 items-center gap-6 border-t border-[var(--border-subtle)] pt-8 sm:grid">
              <div>
                <p className="text-3xl font-bold">9</p>
                <p className="text-sm text-[var(--fg-muted)]">Supported platforms</p>
              </div>
              <div>
                <p className="text-3xl font-bold">5-Step</p>
                <p className="text-sm text-[var(--fg-muted)]">Content Studio</p>
              </div>
              <div>
                <TrustedUsers
                  totalUsers={1000}
                  onProUsersClick={() => scrollToSection('pricing')}
                />
              </div>
            </div>
          </div>

          <SphereVisual />

          {/* Mobile: Get Started (left) and Explore Features (right, below globe) on the same line */}
          <div className="col-span-2 grid grid-cols-2 gap-2 sm:hidden">
            <Link
              to="/register"
              className="group inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90"
            >
              Get Started{' '}
              <ArrowRight
                size={14}
                className="transition-transform duration-200 group-hover:-rotate-45"
              />
            </Link>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="inline-flex min-h-9 items-center justify-center rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold text-[var(--fg-ink)] transition hover:bg-[var(--surface-hover)]"
            >
              Explore Features
            </button>
          </div>

          {/* Mobile: Stats + TrustedUsers row */}
          <div className="col-span-2 grid grid-cols-3 items-center gap-1 border-t border-[var(--border-subtle)] pt-2.5 sm:hidden">
            <div>
              <p className="text-xs font-bold">9</p>
              <p className="text-[9px] leading-tight text-[var(--fg-muted)]">Supported platforms</p>
            </div>
            <div>
              <p className="text-xs font-bold">5-Step</p>
              <p className="text-[9px] leading-tight text-[var(--fg-muted)]">Content Studio</p>
            </div>
            <div className="min-w-0 origin-left scale-[0.65]">
              <TrustedUsers
                totalUsers={1000}
                onProUsersClick={() => scrollToSection('pricing')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Supported Platforms */}
      <section className="border-b border-[var(--border-subtle)] py-12 lg:py-14">
        <div className="w-full px-6 sm:px-10 lg:px-14">
          <div className="mx-auto mb-6 max-w-3xl text-center">
            <p className="text-sm font-semibold tracking-wider text-[var(--accent)] uppercase">
              Supported Platforms
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-3xl">
              Built for every channel your audience uses
            </h2>
          </div>

          <div className="flex flex-col items-center gap-6 rounded-2xl bg-[var(--surface-muted)] px-6 py-7 sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:py-8">
            <div className="text-center lg:shrink-0 lg:text-left">
              <p className="text-xl font-bold whitespace-nowrap text-[var(--fg-ink)] sm:text-2xl">
                Connect your favorite accounts
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4 lg:flex-nowrap lg:justify-end">
              {PLATFORMS.map((platform) => {
                const isTipOpen = activePlatformTip === platform;
                return (
                  <div
                    key={platform}
                    tabIndex={0}
                    role="button"
                    aria-label={PLATFORM_LABELS[platform]}
                    onClick={() =>
                      setActivePlatformTip((prev) => (prev === platform ? null : platform))
                    }
                    className="group relative flex cursor-pointer items-center justify-center rounded-xl transition-transform duration-200 hover:-translate-y-0.5 hover:scale-105 focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                  >
                    <span
                      role="tooltip"
                      className={`pointer-events-none absolute -top-5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold text-[var(--fg-ink)] transition-all duration-150 ${
                        isTipOpen
                          ? '-top-6 opacity-100'
                          : 'opacity-0 group-hover:-top-6 group-hover:opacity-100 group-focus-visible:-top-6 group-focus-visible:opacity-100'
                      }`}
                    >
                      {PLATFORM_LABELS[platform]}
                    </span>
                    <PlatformIcon
                      platform={platform}
                      variant="tile"
                      size={56}
                      className="drop-shadow-sm"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="overflow-x-hidden border-b border-[var(--border-subtle)] py-12 sm:py-20 lg:py-24">
        <div className="w-full px-6 sm:px-10 lg:px-14">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-semibold tracking-wider text-[var(--accent)] uppercase">
              How It Works
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              A focused workflow from first spark to measurable reach
            </h2>
          </div>

          {/* Mobile: tall portrait peek cards with top-right arrow (neutral theme) */}
          <div className="mt-7 -mr-6 sm:hidden">
            <MobileCardDeck
              cards={[
                {
                  key: '01',
                  title: 'Connect Accounts',
                  desc: 'Toggle publishing, DMs, and comment permissions independently per channel.',
                  bottomPreview: (
                    <div className="flex items-center justify-center text-xs">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 font-semibold text-[var(--fg-ink)]">
                        Channels Ready
                      </span>
                    </div>
                  ),
                },
                {
                  key: '02',
                  title: 'Add Media & Brief',
                  desc: 'Upload media, define objective, target audience, language, and brand voice.',
                  bottomPreview: (
                    <div className="flex items-center justify-center text-xs">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 font-semibold text-[var(--fg-ink)]">
                        Brief &amp; Assets
                      </span>
                    </div>
                  ),
                },
                {
                  key: '03',
                  title: 'Generate Native Copy',
                  desc: 'Create distinct captions, hashtags, titles, and tags for each platform.',
                  bottomPreview: (
                    <div className="flex items-center justify-center text-xs">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 font-semibold text-[var(--fg-ink)]">
                        Native Drafts
                      </span>
                    </div>
                  ),
                },
                {
                  key: '04',
                  title: 'Publish or Schedule',
                  desc: 'Dispatch posts immediately or queue them on the timezone calendar.',
                  bottomPreview: (
                    <div className="flex items-center justify-center text-xs">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 font-semibold text-[var(--fg-ink)]">
                        Auto Queue
                      </span>
                    </div>
                  ),
                },
                {
                  key: '05',
                  title: 'Track & Respond',
                  desc: 'Monitor reach vs impressions and reply to comments and DMs in one inbox.',
                  bottomPreview: (
                    <div className="flex items-center justify-center text-xs">
                      <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-2.5 py-1 font-semibold text-[var(--fg-ink)]">
                        Unified Inbox
                      </span>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {/* Desktop / Tablet */}
          <div className="mt-12 hidden gap-5 sm:grid sm:grid-cols-2 lg:grid-cols-5">
            {[
              { step: '01', title: 'Connect Accounts', desc: 'Toggle publishing, DMs, and comment permissions independently per channel.' },
              { step: '02', title: 'Add Media & Brief', desc: 'Upload media, define objective, target audience, language, and brand voice.' },
              { step: '03', title: 'Generate Native Copy', desc: 'Create distinct captions, hashtags, titles, and tags for each platform.' },
              { step: '04', title: 'Publish or Schedule', desc: 'Dispatch posts immediately or queue them on the timezone calendar.' },
              { step: '05', title: 'Track & Respond', desc: 'Monitor reach vs impressions and reply to comments and DMs in one inbox.' },
            ].map((item, idx) => (
              <SlideFromRight key={item.step} delayMs={idx * 90} className="h-full">
                <div className="h-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-6 sm:p-7">
                  <span className="inline-flex rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[#1B1B1B]">
                    {item.step}
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--fg-muted)] sm:text-base">{item.desc}</p>
                </div>
              </SlideFromRight>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 overflow-x-hidden border-b border-[var(--border-subtle)] py-10 lg:py-12">
        <div className="w-full px-6 sm:px-10 lg:px-14">
          <div className="mx-auto mb-6 max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-wider text-[var(--accent)] uppercase">
              Features
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              Everything you need to run social at scale
            </h2>
          </div>

          {/* Mobile: tall portrait peek cards with top-right arrow (neutral theme) */}
          <div className="-mr-6 md:hidden">
            <MobileCardDeck
              cards={[
                {
                  key: 'f1',
                  title: 'AI Content Generation Studio',
                  desc: 'Turn 1–3 lines of context into platform-specific drafts for Instagram, Facebook, LinkedIn, X, YouTube, and Pinterest.',
                  bottomPreview: (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--fg-muted)]">
                        Platform-ready captions &amp; tags
                      </span>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7C3AED] text-white">
                        <PenTool size={16} />
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'f2',
                  title: 'Unified Inbox & Automation',
                  desc: 'Manage Instagram, WhatsApp, Facebook, LinkedIn, and X conversations in one place with keyword triggers.',
                  bottomPreview: (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--fg-muted)]">
                        DMs, comments &amp; auto-replies
                      </span>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                        <MessagesSquare size={16} />
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'f3',
                  title: 'Month, Week & Day Scheduling',
                  desc: 'Click any calendar date to compose, set timezone-aware delivery times, and reschedule with one click.',
                  bottomPreview: (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--fg-muted)]">
                        Timezone-aware queue
                      </span>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E11D48] text-white">
                        <CalendarDays size={16} />
                      </span>
                    </div>
                  ),
                },
                {
                  key: 'f4',
                  title: 'Clear Analytics Separation',
                  desc: 'Track follower growth, engagement, reach, and impressions separately across 7d, 30d, and 90d windows.',
                  bottomPreview: (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--fg-muted)]">
                        Per-network performance
                      </span>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#059669] text-white">
                        <TrendingUp size={16} />
                      </span>
                    </div>
                  ),
                },
              ]}
            />
          </div>

          {/* Desktop / Tablet */}
          <div className="hidden gap-4 md:grid md:grid-cols-2">
            <SlideFromRight delayMs={0} className="h-full">
              <article className="h-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 sm:p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-sm">
                  <PenTool size={20} />
                </div>
                <h3 className="mt-3 text-lg font-bold">AI Content Generation Studio</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Turn 1–3 lines of context into platform-specific drafts for Instagram, Facebook, LinkedIn, X, YouTube, and Pinterest—with character counters, validation warnings, and instant regeneration.
                </p>
              </article>
            </SlideFromRight>

            <SlideFromRight delayMs={90} className="h-full">
              <article className="h-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 sm:p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
                  <MessagesSquare size={20} />
                </div>
                <h3 className="mt-3 text-lg font-bold">Unified Inbox &amp; Keyword Automation</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Manage Instagram, WhatsApp, Facebook, LinkedIn, and X conversations in one place. Build keyword triggers, automate replies, and keep customer notes organized.
                </p>
              </article>
            </SlideFromRight>

            <SlideFromRight delayMs={180} className="h-full">
              <article className="h-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 sm:p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E11D48] text-white shadow-sm">
                  <CalendarDays size={20} />
                </div>
                <h3 className="mt-3 text-lg font-bold">Month, Week &amp; Day Scheduling</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Click any calendar date to compose, set timezone-aware delivery times, reschedule with one click, and track scheduled runs straight into Publishing History.
                </p>
              </article>
            </SlideFromRight>

            <SlideFromRight delayMs={270} className="h-full">
              <article className="h-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 sm:p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm">
                  <TrendingUp size={20} />
                </div>
                <h3 className="mt-3 text-lg font-bold">Clear Analytics Separation</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                  Track follower growth, engagement, reach, and impressions separately across 7d, 30d, and 90d windows with clean visual breakdowns per network.
                </p>
              </article>
            </SlideFromRight>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 border-b border-[var(--border-subtle)] py-6 sm:py-10 lg:py-12">
        <div className="w-full px-2.5 sm:px-10 lg:px-14">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-2 text-center sm:gap-3.5">
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-[var(--accent)] uppercase sm:text-xs">
                Pricing
              </p>
              <h2 className="mt-0.5 text-lg font-bold tracking-tight sm:mt-1 sm:text-3xl lg:text-4xl">
                Simple, transparent plans for every stage
              </h2>
            </div>

            <div className="inline-flex rounded-xl border border-[var(--border-strong)] p-0.5 sm:p-1">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`min-h-7 rounded-lg px-2.5 text-[11px] font-semibold transition sm:min-h-9 sm:px-4 sm:text-sm ${
                  billingCycle === 'monthly' ? 'bg-[var(--accent)] text-[#1B1B1B]' : 'text-[var(--fg-muted)]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`min-h-7 rounded-lg px-2.5 text-[11px] font-semibold transition sm:min-h-9 sm:px-4 sm:text-sm ${
                  billingCycle === 'annual' ? 'bg-[var(--accent)] text-[#1B1B1B]' : 'text-[var(--fg-muted)]'
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1.5 sm:mt-7 sm:gap-5">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const price = billingCycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
              return (
                <div
                  key={plan.id}
                  className={`flex min-w-0 flex-col justify-between rounded-xl border p-2 transition-all duration-200 hover:z-10 hover:-translate-y-1.5 hover:scale-[1.03] hover:shadow-xl sm:rounded-2xl sm:p-6 lg:p-7 ${
                    plan.highlighted
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <h3 className="text-xs font-bold sm:text-xl">{plan.name}</h3>
                      {plan.highlighted && (
                        <span className="rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[8px] font-bold text-[#1B1B1B] sm:px-2.5 sm:text-xs">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 hidden text-sm text-[var(--fg-muted)] sm:block">{plan.tagline}</p>
                    <p className="mt-1.5 text-lg font-bold sm:mt-4 sm:text-4xl">
                      $<AnimatedPrice value={price} />
                      <span className="text-[9px] font-normal text-[var(--fg-muted)] sm:text-sm">/mo</span>
                    </p>
                    <ul className="mt-2 space-y-1 text-[8px] leading-tight sm:mt-5 sm:space-y-2 sm:text-sm">
                      {plan.features.map((f) => (
                        <li
                          key={f.label}
                          className={`flex items-start gap-1 sm:items-center sm:gap-2 ${
                            f.included ? 'text-[var(--fg-ink)]' : 'text-[var(--fg-subtle)] line-through'
                          }`}
                        >
                          <Check
                            size={10}
                            className={`mt-0.5 shrink-0 sm:mt-0 sm:h-[15px] sm:w-[15px] ${
                              f.included ? 'text-[var(--accent)]' : 'opacity-40'
                            }`}
                          />
                          <span className="min-w-0 break-words">{f.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to="/register"
                    className={`mt-3 inline-flex min-h-7 items-center justify-center rounded-lg px-1.5 text-[9px] font-semibold transition sm:mt-6 sm:min-h-11 sm:rounded-xl sm:px-4 sm:text-sm ${
                      plan.highlighted
                        ? 'bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border border-[var(--border-strong)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    Get Started
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="scroll-mt-20 border-b border-[var(--border-subtle)] py-12 sm:py-20 lg:py-24">
        <div className="w-full px-6 sm:px-10 lg:px-14">
          <div className="mx-auto mb-8 max-w-3xl text-center sm:mb-12">
            <p className="text-sm font-semibold tracking-wider text-[var(--accent)] uppercase">
              About SOCIAL SPHERE
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
              All Your Social Tools, Unified
            </h2>
          </div>

          <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
            <div className="text-center lg:text-left">
              <p className="text-sm leading-relaxed text-[var(--fg-muted)] sm:text-lg">
                SOCIAL SPHERE brings everything social into one simple workspace. Securely connect your accounts, create platform-specific AI content, schedule posts across time zones, manage DMs and comments from one inbox, and track performance across every platform—all without switching between multiple tools.
              </p>
            </div>

            <div className="overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-sm">
              <img
                src={aboutWorkspaceImg}
                alt="All your social tools unified in SOCIAL SPHERE workspace"
                className="h-auto w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Contact & FAQs */}
      <section id="contact" className="scroll-mt-20 border-b border-[var(--border-subtle)] py-6 sm:py-20 lg:py-24">
        <div className="w-full px-3 sm:px-10 lg:px-14">
          <div className="mx-auto mb-4 max-w-3xl text-center sm:mb-12">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold uppercase sm:px-4 sm:py-1.5">
              <Mail size={14} className="text-[var(--accent)]" /> Contact
            </span>
          </div>

          <div className="grid gap-4 lg:grid-cols-5 lg:items-stretch lg:gap-10">
            <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5 sm:rounded-3xl sm:p-8 lg:col-span-2">
              <div className="space-y-2.5 lg:space-y-4">
                <div>
                  <p className="text-[11px] font-semibold tracking-wider text-[var(--accent)] uppercase sm:text-xs">
                    Connect with us
                  </p>
                  <p className="mt-1 hidden text-sm leading-relaxed text-[var(--fg-muted)] lg:block">
                    Reach out for onboarding, agency workspace setup, or platform integration help.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-3">
                  <a
                    href="mailto:hello@socialsphere.com"
                    className="flex min-w-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11px] font-medium text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] sm:gap-3.5 sm:px-4 sm:py-3 sm:text-sm"
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EA4335] text-white sm:h-9 sm:w-9">
                      <Mail size={16} className="sm:h-[18px] sm:w-[18px]" />
                    </span>
                    <span className="truncate">hello@socialsphere.com</span>
                  </a>

                  <a
                    href="tel:+15550102026"
                    className="flex min-w-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11px] font-medium text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] sm:gap-3.5 sm:px-4 sm:py-3 sm:text-sm"
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white sm:h-9 sm:w-9">
                      <Phone size={16} className="sm:h-[18px] sm:w-[18px]" />
                    </span>
                    <span className="truncate">+1 (555) 010-2026</span>
                  </a>

                  <div className="col-span-2 flex min-w-0 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-[11px] font-medium text-[var(--fg-ink)] lg:col-span-1 sm:gap-3.5 sm:px-4 sm:py-3 sm:text-sm">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#10B981] text-white sm:h-9 sm:w-9">
                      <MapPin size={16} className="sm:h-[18px] sm:w-[18px]" />
                    </span>
                    <span className="truncate">Hyderabad, India</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-t border-[var(--border-subtle)] pt-2.5 sm:pt-4">
                <div className="grid grid-cols-2 gap-2 sm:gap-3">
                  <a
                    href="#contact"
                    aria-label="Instagram"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] sm:gap-2.5 sm:px-4 sm:py-2.5 sm:text-sm"
                  >
                    <PlatformIcon platform="instagram" variant="tile" size={20} />
                    <span>Instagram</span>
                  </a>

                  <a
                    href="#contact"
                    aria-label="X (Twitter)"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--fg-ink)] transition hover:border-[var(--border-strong)] sm:gap-2.5 sm:px-4 sm:py-2.5 sm:text-sm"
                  >
                    <PlatformIcon platform="x" variant="tile" size={20} />
                    <span>X (Twitter)</span>
                  </a>
                </div>
                <p className="hidden text-center text-xs text-[var(--fg-muted)] lg:block">
                  Support hours: Mon–Fri, 9:00 AM – 6:00 PM IST
                </p>
              </div>
            </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 sm:rounded-3xl sm:p-8 lg:col-span-3 lg:p-10">
            {submittedData ? (
              <div role="status" className="space-y-4 py-4">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent)] text-[#1B1B1B]">
                  <CheckCircle2 size={24} />
                </div>
                <h3 className="text-2xl font-bold">Message Received</h3>
                <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
                  Thank you, <span className="font-semibold text-[var(--fg-ink)]">{submittedData.name}</span>. Your inquiry regarding <span className="font-semibold text-[var(--fg-ink)]">&ldquo;{submittedData.subject}&rdquo;</span> has been sent to our team.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedData(null)}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] px-4 text-sm font-semibold hover:bg-[var(--surface-hover)]"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onContactSubmit)} noValidate className="space-y-2.5 sm:space-y-4">
                <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                  <div>
                    <label htmlFor="landing-contact-name" className="mb-1 block text-xs font-medium sm:mb-1.5 sm:text-sm">
                      Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="landing-contact-name"
                      type="text"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby={errors.name ? 'landing-contact-name-err' : undefined}
                      {...register('name')}
                      className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs sm:min-h-12 sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
                      placeholder="Alex Rivera"
                    />
                    {errors.name && (
                      <p id="landing-contact-name-err" className="mt-1 text-[11px] font-medium text-[var(--fg-ink)] sm:text-xs">
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="landing-contact-email" className="mb-1 block text-xs font-medium sm:mb-1.5 sm:text-sm">
                      Email <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="landing-contact-email"
                      type="email"
                      autoComplete="email"
                      spellCheck={false}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={errors.email ? 'landing-contact-email-err' : undefined}
                      {...register('email')}
                      className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs sm:min-h-12 sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
                      placeholder="you@company.com"
                    />
                    {errors.email && (
                      <p id="landing-contact-email-err" className="mt-1 text-[11px] font-medium text-[var(--fg-ink)] sm:text-xs">
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="landing-contact-subject" className="mb-1 block text-xs font-medium sm:mb-1.5 sm:text-sm">
                    Subject <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="landing-contact-subject"
                    type="text"
                    aria-invalid={Boolean(errors.subject)}
                    aria-describedby={errors.subject ? 'landing-contact-subject-err' : undefined}
                    {...register('subject')}
                    className="min-h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs sm:min-h-12 sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
                    placeholder="Team onboarding & channel setup"
                  />
                  {errors.subject && (
                    <p id="landing-contact-subject-err" className="mt-1 text-[11px] font-medium text-[var(--fg-ink)] sm:text-xs">
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="landing-contact-message" className="mb-1 block text-xs font-medium sm:mb-1.5 sm:text-sm">
                    Message <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="landing-contact-message"
                    rows={2}
                    aria-invalid={Boolean(errors.message)}
                    aria-describedby={errors.message ? 'landing-contact-message-err' : undefined}
                    {...register('message')}
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs sm:min-h-28 sm:rounded-xl sm:px-3.5 sm:py-2.5 sm:text-sm"
                    placeholder="Tell us about your team and social channels..."
                  />
                  {errors.message && (
                    <p id="landing-contact-message-err" className="mt-1 text-[11px] font-medium text-[var(--fg-ink)] sm:text-xs">
                      {errors.message.message}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-xs font-semibold text-[#1B1B1B] transition hover:opacity-90 disabled:opacity-60 sm:min-h-12 sm:rounded-xl sm:px-6 sm:text-sm"
                >
                  <Send size={14} className="sm:h-4 sm:w-4" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="overflow-x-hidden py-10 sm:py-16 lg:py-20">
        <div className="w-full px-4 sm:px-10 lg:px-14">
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-12">
            {/* Desktop Left Display Title */}
            <div className="hidden min-w-0 lg:col-span-5 lg:block">
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-widest text-[var(--fg-muted)] uppercase">
                <span className="inline-block h-px w-4 bg-[var(--fg-muted)]" />
                <span>Practical Coordinates</span>
              </div>
              <h2 className="mt-4 font-['Playfair_Display',Georgia,serif] text-6xl leading-[0.94] font-normal tracking-tight text-[var(--fg-ink)] xl:text-7xl">
                BEFORE
                <br />
                WE
                <br />
                BEGIN.
              </h2>
            </div>

            {/* Right Accordion List (also full-width on mobile) */}
            <div className="min-w-0 lg:col-span-7">
              <h2 className="mb-4 text-center font-['Playfair_Display',Georgia,serif] text-2xl font-medium tracking-tight lg:hidden">
                Frequently Asked Questions
              </h2>
              <div className="w-full">
                {FAQS.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div
                      key={faq.q}
                      className="border-t border-[var(--border-subtle)] last:border-b"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        className="flex min-h-11 w-full items-center justify-between gap-3 py-3 pr-1 text-left font-['Playfair_Display',Georgia,serif] text-xs font-normal text-[var(--fg-ink)] transition hover:opacity-80 sm:min-h-14 sm:gap-4 sm:py-4 sm:text-lg"
                      >
                        <span className="min-w-0 flex-1 truncate">{faq.q}</span>
                        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center">
                          {isOpen ? (
                            <X size={16} className="text-[var(--fg-ink)] sm:h-[18px] sm:w-[18px]" />
                          ) : (
                            <Plus size={16} className="text-[var(--fg-ink)] sm:h-[18px] sm:w-[18px]" />
                          )}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="pb-3.5 text-xs leading-relaxed text-[var(--fg-muted)] sm:pb-4 sm:text-sm">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
