import React, { useMemo, useState } from 'react';
import { Globe2, Lock, MapPin, Plus, X } from 'lucide-react';
import type { GeoTarget, IndividualPlanId, PlatformConfig, UserProfile } from '../types';
import { COUNTRIES, getCountryByCode } from '../data/countries';
import {
  getCitiesForState,
  getLocationDisplayLabel,
  getStatesForCountry,
  validateGeoHierarchy,
} from '../data/geography';
import { evaluateIndividualGeoPermission } from '../utils/rules';

interface GeoTargetingSelectorProps {
  user: UserProfile;
  config: PlatformConfig;
  value: GeoTarget;
  onChange: (next: GeoTarget) => void;
  onRequestUpgrade?: (plan?: IndividualPlanId) => void;
}

export const GeoTargetingSelector: React.FC<GeoTargetingSelectorProps> = ({
  user,
  config,
  value,
  onChange,
}) => {
  const [countrySearch, setCountrySearch] = useState('');
  const isIndividual = user.role === 'individual';
  const isCommercial =
    user.role === 'company' || user.role === 'brand' || user.role === 'advertiser';
  const allowForeignOverride = config.emergencyControls.allowIndividualForeignTargeting;

  const regCountry = getCountryByCode(user.countryCode);
  const hierarchyValidation = validateGeoHierarchy(value);
  const individualCheck = isIndividual
    ? evaluateIndividualGeoPermission(user, value, allowForeignOverride)
    : null;

  const availableCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      if (!config.enabledCountries.includes(c.code)) return false;
      if (config.emergencyControls.restrictedCountries.includes(c.code)) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
    });
  }, [countrySearch, config.enabledCountries, config.emergencyControls.restrictedCountries]);

  // Individual user scope shortcuts: Whole Country, Registered State, Registered City
  const setIndividualScope = (scope: 'country' | 'state' | 'city') => {
    if (scope === 'country') {
      onChange({ countries: [user.countryCode], states: [], cities: [], isWorldwide: false });
    } else if (scope === 'state' && user.stateProvince) {
      onChange({
        countries: [user.countryCode],
        states: [user.stateProvince],
        cities: [],
        isWorldwide: false,
      });
    } else if (scope === 'city' && user.stateProvince && user.city) {
      onChange({
        countries: [user.countryCode],
        states: [user.stateProvince],
        cities: [user.city],
        isWorldwide: false,
      });
    }
  };

  // Commercial / Admin multi-level cascading selection
  const toggleCountry = (code: string) => {
    if (value.isWorldwide) return;
    const upper = code.toUpperCase();
    const exists = value.countries.includes(upper);
    let nextCountries: string[];
    if (exists) {
      nextCountries = value.countries.filter((c) => c !== upper);
      if (nextCountries.length === 0) return;
    } else {
      nextCountries = [...value.countries, upper];
    }
    // Prune invalid child states and cities when a parent country is removed
    const validStateNames = new Set(
      nextCountries.flatMap((c) => getStatesForCountry(c).map((s) => s.name))
    );
    const nextStates = value.states.filter((s) => validStateNames.has(s));
    const validCityNames = new Set(
      nextCountries.flatMap((c) =>
        nextStates.flatMap((s) => getCitiesForState(c, s).map((ct) => ct.name))
      )
    );
    const nextCities = value.cities.filter((ct) => validCityNames.has(ct));
    onChange({ countries: nextCountries, states: nextStates, cities: nextCities, isWorldwide: false });
  };

  const toggleState = (stateName: string) => {
    const exists = value.states.includes(stateName);
    const nextStates = exists
      ? value.states.filter((s) => s !== stateName)
      : [...value.states, stateName];
    const validCityNames = new Set(
      value.countries.flatMap((c) =>
        nextStates.flatMap((s) => getCitiesForState(c, s).map((ct) => ct.name))
      )
    );
    const nextCities = value.cities.filter((ct) => validCityNames.has(ct));
    onChange({ ...value, states: nextStates, cities: nextCities, isWorldwide: false });
  };

  const toggleCity = (cityName: string) => {
    const exists = value.cities.includes(cityName);
    const nextCities = exists
      ? value.cities.filter((ct) => ct !== cityName)
      : [...value.cities, cityName];
    onChange({ ...value, cities: nextCities, isWorldwide: false });
  };

  const stateChoices = value.countries.flatMap((code) =>
    getStatesForCountry(code).map((s) => ({ countryCode: code, stateName: s.name }))
  );

  const cityChoices = value.states.flatMap((stateName) => {
    const cities: Array<{ countryCode: string; stateName: string; cityName: string }> = [];
    for (const code of value.countries) {
      for (const ct of getCitiesForState(code, stateName)) {
        cities.push({ countryCode: code, stateName, cityName: ct.name });
      }
    }
    return cities;
  });

  const activeIndividualScope =
    value.cities.length > 0 ? 'city' : value.states.length > 0 ? 'state' : 'country';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Geographic Audience Targeting
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Active restriction: <strong className="text-slate-900 dark:text-white">{getLocationDisplayLabel(value)}</strong>
          </p>
        </div>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Enforced on feed, search, direct links & voting
        </span>
      </div>

      {/* Individual User Locked Scope */}
      {isIndividual && !allowForeignOverride ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setIndividualScope('country')}
              className={`text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                activeIndividualScope === 'country'
                  ? 'border-blue-600 dark:border-cyan-400 bg-blue-50 dark:bg-cyan-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                {regCountry.flag} {regCountry.name}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                All states & cities (Default)
              </p>
            </button>
            <button
              type="button"
              disabled={!user.stateProvince}
              onClick={() => setIndividualScope('state')}
              className={`text-left rounded-lg border p-3 transition-colors cursor-pointer disabled:opacity-50 ${
                activeIndividualScope === 'state'
                  ? 'border-blue-600 dark:border-cyan-400 bg-blue-50 dark:bg-cyan-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {user.stateProvince || 'State not set'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Registered state/province only
              </p>
            </button>
            <button
              type="button"
              disabled={!user.city || !user.stateProvince}
              onClick={() => setIndividualScope('city')}
              className={`text-left rounded-lg border p-3 transition-colors cursor-pointer disabled:opacity-50 ${
                activeIndividualScope === 'city'
                  ? 'border-blue-600 dark:border-cyan-400 bg-blue-50 dark:bg-cyan-950/30'
                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              <p className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                {user.city || 'City not set'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Registered city only
              </p>
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs">
            <div className="flex items-start gap-2 text-slate-600 dark:text-slate-300">
              <Lock className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Foreign countries and Worldwide distribution are locked for Individual accounts. Only free non-commercial opinion polls within your registered area are permitted.
              </span>
            </div>
          </div>

          {individualCheck && !individualCheck.allowed && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {individualCheck.reason}
            </p>
          )}
        </div>
      ) : (
        /* Commercial / Brand / Advertiser / Admin Cascading Multi-Level Targeting */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3.5">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={value.isWorldwide}
                onChange={(e) =>
                  onChange({
                    countries: e.target.checked ? [] : [user.countryCode],
                    states: [],
                    cities: [],
                    isWorldwide: e.target.checked,
                  })
                }
              />
              <Globe2 className="w-4 h-4 text-blue-600 dark:text-cyan-400" aria-hidden="true" />
              <span>Worldwide distribution (All enabled markets)</span>
            </label>
            {isCommercial && (
              <span className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
                Worldwide: ${config.companyPricing.worldwideDistributionUsd}
              </span>
            )}
          </div>

          {!value.isWorldwide && (
            <>
              {/* Level 1: Countries */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Level 1 · Target Countries ({value.countries.length})
                  </span>
                  <input
                    type="search"
                    aria-label="Filter countries"
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    placeholder="Search country..."
                    className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 pr-1">
                  {availableCountries.map((c) => {
                    const selected = value.countries.includes(c.code);
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => toggleCountry(c.code)}
                        className={`text-left px-2.5 py-1.5 rounded-lg border text-xs transition-colors cursor-pointer truncate ${
                          selected
                            ? 'border-blue-600 dark:border-cyan-400 bg-blue-50 dark:bg-cyan-950/30 font-semibold text-blue-800 dark:text-cyan-300'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                        }`}
                      >
                        {c.flag} {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Level 2: States / Provinces (cascaded from selected countries) */}
              {stateChoices.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Level 2 · States / Provinces (Optional · {value.states.length} selected)
                    </span>
                    {value.states.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChange({ ...value, states: [], cities: [] })}
                        className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        Clear states
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {stateChoices.map((st) => {
                      const active = value.states.includes(st.stateName);
                      const isRestricted = config.emergencyControls.restrictedStates.includes(st.stateName);
                      return (
                        <button
                          key={`${st.countryCode}-${st.stateName}`}
                          type="button"
                          disabled={isRestricted}
                          onClick={() => toggleState(st.stateName)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs cursor-pointer disabled:opacity-40 ${
                            active
                              ? 'border-blue-600 dark:border-cyan-400 bg-blue-50 dark:bg-cyan-950/30 font-semibold text-blue-800 dark:text-cyan-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                          }`}
                        >
                          {active ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                          <span>
                            {st.stateName} <span className="text-slate-400">({st.countryCode})</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Level 3: Cities (cascaded strictly from selected states) */}
              {cityChoices.length > 0 && (
                <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Level 3 · Cities (Optional · {value.cities.length} selected)
                    </span>
                    {value.cities.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onChange({ ...value, cities: [] })}
                        className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        Clear cities
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cityChoices.map((ct) => {
                      const active = value.cities.includes(ct.cityName);
                      return (
                        <button
                          key={`${ct.countryCode}-${ct.stateName}-${ct.cityName}`}
                          type="button"
                          onClick={() => toggleCity(ct.cityName)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs cursor-pointer ${
                            active
                              ? 'border-cyan-600 dark:border-cyan-400 bg-cyan-50 dark:bg-cyan-950/40 font-semibold text-cyan-800 dark:text-cyan-200'
                              : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-cyan-400'
                          }`}
                        >
                          {active ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                          <span>{ct.cityName}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {!hierarchyValidation.valid && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {hierarchyValidation.errors[0]}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
