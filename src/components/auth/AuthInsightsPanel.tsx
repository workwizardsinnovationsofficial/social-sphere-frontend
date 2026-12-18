import { RefreshCw, TrendingUp } from 'lucide-react';

const BARS = [
  { bottom: 38, mid: 26, top: 18, delay: '0ms' },
  { bottom: 52, mid: 34, top: 24, delay: '70ms' },
  { bottom: 26, mid: 22, top: 16, delay: '140ms' },
  { bottom: 48, mid: 32, top: 22, delay: '210ms' },
  { bottom: 40, mid: 28, top: 20, delay: '280ms' },
  { bottom: 56, mid: 34, top: 24, delay: '350ms' },
];

export function AuthInsightsPanel() {
  return (
    <div className="hidden lg:flex lg:items-center lg:justify-center lg:p-6">
      <div className="relative flex h-full min-h-[600px] w-full flex-col items-center justify-center overflow-hidden rounded-3xl bg-[#E1F0CE] px-10 py-12 text-[#1B1B1B] dark:bg-[#222E1A] dark:text-[#F4F1E9]">
        <div className="mb-10 flex flex-col items-center text-center">
          <span className="rounded-md bg-[#4A6B2A] px-2.5 py-1 text-[11px] font-bold tracking-wider text-white uppercase">
            NEW
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Introducing Insights
          </h2>
        </div>

        {/* Chart Stage */}
        <div className="relative flex h-72 w-full max-w-[440px] items-end justify-center px-6 pb-8">
          {/* Subtle grid lines */}
          <div className="pointer-events-none absolute inset-x-4 top-6 bottom-8 flex flex-col justify-between">
            <span className="h-px w-full bg-[#1B1B1B]/10 dark:bg-white/10" />
            <span className="h-px w-full bg-[#1B1B1B]/10 dark:bg-white/10" />
            <span className="h-px w-full bg-[#1B1B1B]/10 dark:bg-white/10" />
            <span className="h-px w-full bg-[#1B1B1B]/15 dark:bg-white/15" />
          </div>

          {/* Stage 1: Animated Stacked Bars */}
          <div className="relative z-10 flex w-full items-end justify-between gap-3.5 px-4">
            {BARS.map((bar, idx) => (
              <div
                key={idx}
                style={{ animationDelay: bar.delay }}
                className="ss-bar-grow flex flex-1 flex-col overflow-hidden rounded-t-md"
              >
                <div style={{ height: `${bar.top}px` }} className="w-full bg-[#9ECF68]" />
                <div style={{ height: `${bar.mid}px` }} className="w-full bg-[#66943E]" />
                <div style={{ height: `${bar.bottom}px` }} className="w-full bg-[#3B5926]" />
              </div>
            ))}
          </div>

          {/* Stage 2: Animated Dashed Curved Trend Line */}
          <svg
            viewBox="0 0 400 220"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <path
              d="M 16 174 Q 280 185 370 32"
              fill="none"
              stroke="#3B5926"
              strokeWidth="3"
              strokeDasharray="6 6"
              strokeLinecap="round"
              className="ss-line-draw"
            />
            <polygon
              points="370,22 361,38 378,38"
              fill="#3B5926"
              className="ss-fade-up"
            />
          </svg>

          {/* Stage 3: Floating Insight Callout Cards */}
          <div className="ss-fade-up absolute top-3 left-3 z-30 rounded-xl border border-black/5 bg-white px-4 py-2.5 text-[#1B1B1B] shadow-md">
            <p className="text-[11px] font-medium text-neutral-500">Impressions</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight">33,500</span>
              <TrendingUp size={15} className="text-[#568A28]" />
            </div>
          </div>

          <div className="ss-fade-up absolute top-14 right-2 z-30 rounded-xl border border-black/5 bg-white px-4 py-2.5 text-[#1B1B1B] shadow-md">
            <p className="text-[11px] font-medium text-neutral-500">Followers</p>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight">120k</span>
              <TrendingUp size={15} className="text-[#568A28]" />
            </div>
          </div>

          <div className="ss-fade-up absolute -bottom-3 left-1/2 z-30 w-[290px] -translate-x-1/2 rounded-2xl border border-black/5 bg-white px-4 py-3.5 text-[#1B1B1B] shadow-lg">
            <p className="text-[10px] font-bold tracking-wider text-[#2563EB] uppercase">
              Your Weekly Takeaway
            </p>
            <div className="mt-2 flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F3E8FF] text-[#7E22CE]">
                <RefreshCw size={15} />
              </span>
              <p className="text-xs font-semibold leading-snug text-[#1B1B1B]">
                Repost Your Popular Post To Increase Engagement
              </p>
            </div>
          </div>
        </div>

        <p className="ss-fade-up mt-10 text-sm font-medium text-[#2F441E] dark:text-[#C4D9AE]">
          Analytics that show you your next move
        </p>
      </div>
    </div>
  );
}
