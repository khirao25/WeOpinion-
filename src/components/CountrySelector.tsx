import React, { useMemo, useState } from 'react';
import { Check, Globe2, Lock, Search } from 'lucide-react';
import type { AccountRole, IndividualPlanId, PlatformConfig } from '../types';
import { getCountryByCode, searchCountries } from '../data/countries';
import { evaluateDistributionPermission } from '../utils/rules';

interface CountrySelectorProps {
  role: AccountRole;
  planId: IndividualPlanId;
  registeredCountry: string;
  selectedCountries: string[];
  isWorldwide: boolean;
  pollCredits?: number;
  config: PlatformConfig;
  onChange: (next: { selectedCountries: string[]; isWorldwide: boolean }) => void;
  onRequestUpgrade: (recommendedPlan?: IndividualPlanId) => void;
}

export const CountrySelector: React.FC<CountrySelectorProps> = ({
  role,
  planId,
  registeredCountry,
  selectedCountries,
  isWorldwide,
  pollCredits = 0,
  config,
  onChange,
  onRequestUpgrade,
}) => {
  const [query, setQuery] = useState('');
  const regInfo = getCountryByCode(registeredCountry);
  const filtered = useMemo(() => searchCountries(query), [query]);

  const check = evaluateDistributionPermission({
    role,
    planId,
    registeredCountry,
    selectedCountries,
    isWorldwide,
    pollCredits,
    config,
  });

  const isFreeIndividual = role === 'individual' && planId === 'FREE';
  const planConfig = config.individualPlans.find((p) => p.id === planId);
  const worldwideLocked = role === 'individual' && !planConfig?.worldwideAllowed;

  const toggleCountry = (code: string) => {
    if (isWorldwide) {
      onChange({ isWorldwide: false, selectedCountries: [code] });
      return;
    }
    const exists = selectedCountries.includes(code);
    if (exists) {
      if (selectedCountries.length === 1) return; // keep at least one
      onChange({
        isWorldwide: false,
        selectedCountries: selectedCountries.filter((c) => c !== code),
      });
      return;
    }
    const next = [...selectedCountries, code];
    const perm = evaluateDistributionPermission({
      role,
      planId,
      registeredCountry,
      selectedCountries: next,
      isWorldwide: false,
      pollCredits,
      config,
    });
    if (!perm.allowed && perm.requiresUpgrade) {
      onRequestUpgrade(perm.recommendedPlan);
      return;
    }
    onChange({ isWorldwide: false, selectedCountries: next });
  };

  const toggleWorldwide = () => {
    if (worldwideLocked) {
      onRequestUpgrade('GLOBAL');
      return;
    }
    onChange({
      isWorldwide: !isWorldwide,
      selectedCountries: selectedCountries.length > 0 ? selectedCountries : [registeredCountry],
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Country-based audience distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Registered country default: {regInfo.flag} {regInfo.name} ({regInfo.code})
            <span aria-hidden="true"> · </span>
            {role === 'company' || role === 'brand'
              ? `Base $${config.companyPricing.baseSingleCountryUsd} · +$${config.companyPricing.additionalCountryUsd}/country · Worldwide $${config.companyPricing.worldwideDistributionUsd}`
              : `Current plan: ${planId}`}
          </p>
        </div>

        <button
          type="button"
          onClick={toggleWorldwide}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isWorldwide
              ? 'border-cyan-500 bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
              : worldwideLocked
              ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-slate-500 dark:text-slate-400'
              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
          Worldwide Distribution
          {worldwideLocked && <Lock className="w-3 h-3" aria-hidden="true" />}
        </button>
      </div>

      {/* Distribution notice */}
      {!check.allowed || isFreeIndividual ? (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 px-4 py-3 text-xs text-slate-700 dark:text-slate-200">
          <span className="leading-relaxed">
            {isFreeIndividual
              ? `Free plan distributes polls within ${regInfo.name} only. Selecting additional countries or Worldwide requires an eligible paid plan.`
              : check.reason}
          </span>
          <button
            type="button"
            onClick={() => onRequestUpgrade(check.recommendedPlan ?? 'PREMIUM')}
            className="px-3.5 py-2 font-semibold rounded-md bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            View Upgrade Plans
          </button>
        </div>
      ) : (
        <p className="text-xs text-emerald-700 dark:text-emerald-400">{check.reason}</p>
      )}

      {/* Searchable country grid */}
      <div className="space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search countries"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by country name, ISO code, or region..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
          {filtered.map((country) => {
            const isSelected = isWorldwide || selectedCountries.includes(country.code);
            const isDefault = country.code === regInfo.code;
            const locked =
              !isWorldwide &&
              isFreeIndividual &&
              country.code !== regInfo.code;
            return (
              <button
                key={country.code}
                type="button"
                onClick={() => toggleCountry(country.code)}
                className={`flex items-center justify-between gap-2 px-3 py-2 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 dark:border-cyan-500 bg-blue-50/70 dark:bg-cyan-950/30 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060E1F] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span aria-hidden="true">{country.flag}</span>
                  <span className="truncate font-medium">{country.name}</span>
                  {isDefault && (
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                      (Default)
                    </span>
                  )}
                </span>
                {locked ? (
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-label="Upgrade required" />
                ) : isSelected ? (
                  <Check className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" aria-hidden="true" />
                ) : (
                  <span className="text-[10px] text-slate-400 shrink-0">{country.code}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary line */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
        <span>
          Visibility summary:{' '}
          <strong className="text-slate-900 dark:text-white">
            {isWorldwide
              ? 'All supported countries (Worldwide)'
              : selectedCountries
                  .map((code) => `${getCountryByCode(code).flag} ${getCountryByCode(code).name}`)
                  .join(', ')}
          </strong>
        </span>
        <span className="tabular-nums text-slate-500 dark:text-slate-400">
          {isWorldwide ? 'Global discovery' : `${selectedCountries.length} market(s) selected`}
        </span>
      </div>
    </div>
  );
};
