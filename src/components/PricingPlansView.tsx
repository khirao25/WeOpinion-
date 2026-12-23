import React, { useState } from 'react';
import { Check } from 'lucide-react';
import type { IndividualPlanId, PlatformConfig, UserProfile } from '../types';
import { formatCurrency } from '../data/plans';

interface PricingPlansViewProps {
  user: UserProfile;
  config: PlatformConfig;
  highlightedPlan?: IndividualPlanId;
  onUpgradePlan: (planId: IndividualPlanId, cadence: 'monthly' | 'annual') => Promise<void>;
}

export const PricingPlansView: React.FC<PricingPlansViewProps> = ({
  user,
  config,
  highlightedPlan,
  onUpgradePlan,
}) => {
  const [cadence, setCadence] = useState<'monthly' | 'annual'>('monthly');
  const [busyPlan, setBusyPlan] = useState<IndividualPlanId | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSelect = async (planId: IndividualPlanId) => {
    setStatusMsg(null);
    setBusyPlan(planId);
    try {
      await onUpgradePlan(planId, cadence);
      setStatusMsg(`Plan updated to ${planId} (${cadence}) via verified sandbox receipt.`);
    } catch {
      setStatusMsg('Could not complete upgrade. Please retry.');
    } finally {
      setBusyPlan(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Individual Plans & Global Distribution
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            All pricing, country limits, and renewal settings are dynamically managed by platform administrators.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0B1630] border border-slate-200 dark:border-slate-800">
          {(['monthly', 'annual'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCadence(c)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer transition-colors ${
                cadence === c
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {c === 'annual' ? 'Annual (Save ~20%)' : 'Monthly'}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {config.individualPlans.map((plan) => {
          const price = cadence === 'monthly' ? plan.monthlyPriceUsd : plan.annualPriceUsd;
          const isCurrent = user.planTier === plan.id;
          const isRecommended = highlightedPlan === plan.id;
          return (
            <article
              key={plan.id}
              className={`rounded-xl border p-6 flex flex-col justify-between gap-6 bg-white dark:bg-[#0B1630] ${
                isRecommended || isCurrent
                  ? 'border-blue-600 dark:border-cyan-400'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{plan.name}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{plan.audience}</p>
                </div>

                <div>
                  <span className="text-3xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {formatCurrency(price)}
                  </span>
                  {price > 0 && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      /{cadence === 'monthly' ? 'mo' : 'yr'}
                    </span>
                  )}
                </div>

                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || busyPlan === plan.id}
                onClick={() => handleSelect(plan.id)}
                className={`w-full py-2.5 px-4 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-default'
                    : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60'
                }`}
              >
                {isCurrent
                  ? 'Current Plan'
                  : busyPlan === plan.id
                  ? 'Processing...'
                  : price === 0
                  ? 'Switch to Free'
                  : `Upgrade to ${plan.name}`}
              </button>
            </article>
          );
        })}
      </div>

      {/* Company Pay-Per-Poll Pricing Overview */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Company & Brand Pay-Per-Poll Rates
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <p className="text-slate-500 dark:text-slate-400">Single-Country Base</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              ${config.companyPricing.baseSingleCountryUsd}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Additional Country</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              +${config.companyPricing.additionalCountryUsd}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Worldwide Distribution</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              ${config.companyPricing.worldwideDistributionUsd}
            </p>
          </div>
          <div>
            <p className="text-slate-500 dark:text-slate-400">Featured Placement</p>
            <p className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              +${config.companyPricing.featuredPromotionUsd}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
