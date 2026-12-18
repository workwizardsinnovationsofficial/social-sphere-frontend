import { Check, Minus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { SUBSCRIPTION_PLANS } from '../../data/demoPlans';

const COMPARISON_ROWS = [
  { feature: 'Connected social accounts', free: '3', pro: '10', business: '30' },
  { feature: 'AI Content Studio drafts / month', free: '25', pro: '300', business: '1,500' },
  { feature: 'Scheduled posts queue', free: '15', pro: '250', business: '2,000' },
  { feature: 'Team seats', free: '1', pro: '3', business: '12' },
  { feature: 'Unified DM & Comment inbox', free: true, pro: true, business: true },
  { feature: 'Keyword DM automation rules', free: false, pro: true, business: true },
  { feature: 'Approval workflow before publish', free: false, pro: false, business: true },
];

export function PricingPage() {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');

  return (
    <PublicLayout>
      <section className="py-14 sm:py-20">
        <div className="w-full px-4 sm:px-6 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-semibold uppercase">
              Illustrative Demo Pricing
            </span>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-5xl">
              Clear plans that scale with your publishing cadence
            </h1>
            <p className="mt-3 text-base text-[var(--fg-muted)]">
              Switch between monthly and annual previews below. No payment gateway is connected in v1.
            </p>

            <div className="mt-6 inline-flex rounded-xl border border-[var(--border-strong)] p-1">
              <button
                type="button"
                onClick={() => setCycle('monthly')}
                className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${
                  cycle === 'monthly' ? 'bg-[var(--accent)] text-[#1B1B1B]' : 'text-[var(--fg-muted)]'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setCycle('annual')}
                className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition ${
                  cycle === 'annual' ? 'bg-[var(--accent)] text-[#1B1B1B]' : 'text-[var(--fg-muted)]'
                }`}
              >
                Annual (Save 20%)
              </button>
            </div>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {SUBSCRIPTION_PLANS.map((plan) => {
              const price = cycle === 'annual' ? plan.annualPrice : plan.monthlyPrice;
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col justify-between rounded-2xl border p-6 sm:p-8 ${
                    plan.highlighted
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                      : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-bold">{plan.name}</h2>
                      {plan.highlighted && (
                        <span className="rounded-full bg-[var(--accent)] px-3 py-0.5 text-xs font-bold text-[#1B1B1B]">
                          Recommended
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-[var(--fg-muted)]">{plan.tagline}</p>
                    <p className="mt-6 text-4xl font-bold">
                      ${price}
                      <span className="text-sm font-normal text-[var(--fg-muted)]">/month</span>
                    </p>
                    <p className="mt-1 text-xs text-[var(--fg-muted)]">
                      {cycle === 'annual' ? 'Billed annually (illustrative)' : 'Billed monthly (illustrative)'}
                    </p>
                    <ul className="mt-6 space-y-3 text-sm">
                      {plan.features.map((feat) => (
                        <li key={feat.label} className="flex items-start gap-2.5">
                          {feat.included ? (
                            <Check size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                          ) : (
                            <Minus size={16} className="mt-0.5 shrink-0 text-[var(--fg-subtle)]" />
                          )}
                          <span className={feat.included ? '' : 'text-[var(--fg-subtle)]'}>
                            {feat.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to="/register"
                    className={`mt-8 inline-flex min-h-12 items-center justify-center rounded-xl px-4 text-sm font-semibold transition ${
                      plan.highlighted
                        ? 'bg-[var(--accent)] text-[#1B1B1B]'
                        : 'border border-[var(--border-strong)] text-[var(--fg-ink)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    Get Started with {plan.name}
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Comparison Table */}
          <div className="mt-16">
            <h2 className="mb-5 text-2xl font-bold tracking-tight">Feature Comparison</h2>
            <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]">
                    <th className="px-5 py-4 font-semibold">Capability</th>
                    <th className="px-5 py-4 font-semibold">Free</th>
                    <th className="px-5 py-4 font-semibold">Pro</th>
                    <th className="px-5 py-4 font-semibold">Business</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="border-b border-[var(--border-subtle)] last:border-b-0">
                      <td className="px-5 py-3.5 font-medium">{row.feature}</td>
                      {[row.free, row.pro, row.business].map((val, i) => (
                        <td key={i} className="px-5 py-3.5 text-[var(--fg-muted)]">
                          {typeof val === 'boolean' ? (
                            val ? (
                              <Check size={16} className="text-[var(--accent)]" aria-label="Included" />
                            ) : (
                              <Minus size={16} className="opacity-40" aria-label="Not included" />
                            )
                          ) : (
                            <span className="font-semibold text-[var(--fg-ink)]">{val}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
