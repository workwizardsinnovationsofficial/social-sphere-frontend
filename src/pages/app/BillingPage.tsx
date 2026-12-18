import { Check, Receipt } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUBSCRIPTION_PLANS } from '../../data/demoPlans';
import { useSettingsStore } from '../../store/settingsStore';
import { useToastStore } from '../../store/toastStore';
import type { SubscriptionPlan } from '../../types';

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

export function BillingPage() {
  const { planState, changeDemoPlan } = useSettingsStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const [cycle, setCycle] = useState<'monthly' | 'annual'>(planState.billingCycle);

  const currentPlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === planState.currentPlanId) ?? SUBSCRIPTION_PLANS[1];

  const handlePlanSelect = (plan: SubscriptionPlan) => {
    if (plan.id === 'free') {
      changeDemoPlan(plan.id, cycle);
      addToast({
        title: `Switched to ${plan.name} (${cycle})`,
        description: 'Your active plan has been updated.',
        variant: 'success',
      });
      return;
    }
    navigate(`/app/checkout?plan=${plan.id}&cycle=${cycle}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--surface-muted)] p-1">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition sm:text-sm ${
              cycle === 'monthly'
                ? 'bg-[#BBE89B] text-[#141414]'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`min-h-9 rounded-lg px-4 text-xs font-semibold transition sm:text-sm ${
              cycle === 'annual'
                ? 'bg-[#BBE89B] text-[#141414]'
                : 'text-[var(--fg-muted)]'
            }`}
          >
            Annual (Save 20%)
          </button>
        </div>
      </div>

      {/* Plan Cards (Black & White theme) */}
      <section className="grid gap-5 lg:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlan.id && cycle === planState.billingCycle;
          const price = cycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
          const isInteractiveLift = plan.id === 'pro' || plan.id === 'business';
          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-7 ${
                plan.highlighted
                  ? 'border-[#1B1B1B] bg-[var(--bg-canvas)] dark:border-white'
                  : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
              } ${
                isInteractiveLift
                  ? 'transition-all duration-200 hover:z-10 hover:-translate-y-1.5 hover:scale-[1.02] hover:shadow-xl'
                  : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">{plan.name}</h3>
                  {plan.highlighted && (
                    <span className="rounded-full bg-[#BBE89B] px-2.5 py-0.5 text-xs font-bold text-[#141414]">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm text-[var(--fg-muted)]">{plan.tagline}</p>
                <p className="mt-4 text-4xl font-bold">
                  $<AnimatedPrice value={price} />
                  <span className="text-sm font-normal text-[var(--fg-muted)]">/mo</span>
                </p>

                <ul className="mt-5 space-y-2 text-sm">
                  {plan.features.map((f) => (
                    <li
                      key={f.label}
                      className={`flex items-center gap-2 ${
                        f.included ? 'text-[var(--fg-ink)]' : 'text-[var(--fg-subtle)] line-through'
                      }`}
                    >
                      <Check
                        size={15}
                        className={`shrink-0 ${
                          f.included ? 'text-[#1B1B1B] dark:text-white' : 'opacity-40'
                        }`}
                      />
                      <span>{f.label}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent}
                onClick={() => handlePlanSelect(plan)}
                className={`mt-6 min-h-11 w-full rounded-xl px-4 text-sm font-semibold transition ${
                  isCurrent
                    ? 'cursor-default border border-[var(--border-subtle)] opacity-60'
                    : plan.highlighted
                      ? 'bg-[#BBE89B] text-[#141414] hover:bg-[#AEDF8B]'
                      : 'border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                {isCurrent ? 'Active Plan' : 'Get Started'}
              </button>
            </div>
          );
        })}
      </section>

      {/* Billing History */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3.5 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-2 sm:mb-4">
          <div className="flex items-center gap-2">
            <Receipt size={17} className="text-[var(--fg-ink)]" />
            <h2 className="text-base font-bold sm:text-lg">Billing History</h2>
          </div>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
            {planState.invoices.length} {planState.invoices.length === 1 ? 'invoice' : 'invoices'}
          </span>
        </div>

        {/* Mobile Invoice Cards */}
        <div className="space-y-2 sm:hidden">
          {planState.invoices.map((inv) => (
            <div
              key={inv.id}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[var(--fg-ink)]">{inv.id}</span>
                <span className="rounded-full bg-[#BBE89B]/45 px-2 py-0.5 text-[10px] font-bold uppercase text-[#141414] dark:bg-[#BBE89B] dark:text-[#141414]">
                  {inv.status}
                </span>
              </div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[var(--fg-ink)]">
                    {inv.planName}{' '}
                    <span className="font-normal capitalize text-[var(--fg-muted)]">
                      • {inv.cycle}
                    </span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--fg-muted)]">{inv.date}</p>
                </div>
                <span className="shrink-0 text-sm font-bold text-[var(--fg-ink)]">
                  {inv.amount}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] sm:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]">
                <th className="px-4 py-3 font-semibold">Invoice ID</th>
                <th className="px-4 py-3 font-semibold">Date</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 font-semibold">Cycle</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {planState.invoices.map((inv) => (
                <tr
                  key={inv.id}
                  className="border-b border-[var(--border-subtle)] transition last:border-b-0 hover:bg-[var(--surface-muted)]/50"
                >
                  <td className="px-4 py-3 font-mono font-semibold">{inv.id}</td>
                  <td className="px-4 py-3 text-[var(--fg-muted)]">{inv.date}</td>
                  <td className="px-4 py-3 font-medium">{inv.planName}</td>
                  <td className="px-4 py-3 capitalize text-[var(--fg-muted)]">{inv.cycle}</td>
                  <td className="px-4 py-3 font-semibold">{inv.amount}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[#BBE89B]/45 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#141414] dark:bg-[#BBE89B] dark:text-[#141414]">
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
