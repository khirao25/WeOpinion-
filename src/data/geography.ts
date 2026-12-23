import { getCountryByCode } from './countries';

export interface CityNode {
  name: string;
  tier?: 'metro' | 'major' | 'regional';
}

export interface StateNode {
  code: string;
  name: string;
  cities: CityNode[];
}

export interface CountryGeoTree {
  countryCode: string;
  states: StateNode[];
}

/**
 * Standardized Country -> State/Province -> City hierarchy for strict
 * geographic targeting, parent-child validation, and aggregate analytics.
 */
export const GEO_HIERARCHY: CountryGeoTree[] = [
  {
    countryCode: 'IN',
    states: [
      {
        code: 'IN-MH',
        name: 'Maharashtra',
        cities: [
          { name: 'Pune', tier: 'metro' },
          { name: 'Mumbai', tier: 'metro' },
          { name: 'Nagpur', tier: 'major' },
          { name: 'Nashik', tier: 'major' },
          { name: 'Thane', tier: 'metro' },
          { name: 'Chhatrapati Sambhajinagar', tier: 'regional' },
        ],
      },
      {
        code: 'IN-GJ',
        name: 'Gujarat',
        cities: [
          { name: 'Ahmedabad', tier: 'metro' },
          { name: 'Surat', tier: 'major' },
          { name: 'Vadodara', tier: 'major' },
          { name: 'Rajkot', tier: 'regional' },
        ],
      },
      {
        code: 'IN-KA',
        name: 'Karnataka',
        cities: [
          { name: 'Bengaluru', tier: 'metro' },
          { name: 'Mysuru', tier: 'major' },
          { name: 'Hubballi', tier: 'regional' },
          { name: 'Mangaluru', tier: 'regional' },
        ],
      },
      {
        code: 'IN-DL',
        name: 'Delhi NCR',
        cities: [
          { name: 'New Delhi', tier: 'metro' },
          { name: 'Gurugram', tier: 'metro' },
          { name: 'Noida', tier: 'metro' },
          { name: 'Faridabad', tier: 'major' },
        ],
      },
      {
        code: 'IN-TN',
        name: 'Tamil Nadu',
        cities: [
          { name: 'Chennai', tier: 'metro' },
          { name: 'Coimbatore', tier: 'major' },
          { name: 'Madurai', tier: 'regional' },
        ],
      },
      {
        code: 'IN-TS',
        name: 'Telangana',
        cities: [
          { name: 'Hyderabad', tier: 'metro' },
          { name: 'Warangal', tier: 'regional' },
        ],
      },
      {
        code: 'IN-WB',
        name: 'West Bengal',
        cities: [
          { name: 'Kolkata', tier: 'metro' },
          { name: 'Siliguri', tier: 'regional' },
        ],
      },
    ],
  },
  {
    countryCode: 'US',
    states: [
      {
        code: 'US-CA',
        name: 'California',
        cities: [
          { name: 'Los Angeles', tier: 'metro' },
          { name: 'San Francisco', tier: 'metro' },
          { name: 'San Diego', tier: 'major' },
          { name: 'San Jose', tier: 'major' },
        ],
      },
      {
        code: 'US-NY',
        name: 'New York',
        cities: [
          { name: 'New York City', tier: 'metro' },
          { name: 'Buffalo', tier: 'major' },
          { name: 'Albany', tier: 'regional' },
        ],
      },
      {
        code: 'US-TX',
        name: 'Texas',
        cities: [
          { name: 'Austin', tier: 'metro' },
          { name: 'Dallas', tier: 'metro' },
          { name: 'Houston', tier: 'metro' },
          { name: 'San Antonio', tier: 'major' },
        ],
      },
      {
        code: 'US-FL',
        name: 'Florida',
        cities: [
          { name: 'Miami', tier: 'metro' },
          { name: 'Orlando', tier: 'major' },
          { name: 'Tampa', tier: 'major' },
        ],
      },
      {
        code: 'US-WA',
        name: 'Washington',
        cities: [
          { name: 'Seattle', tier: 'metro' },
          { name: 'Bellevue', tier: 'major' },
          { name: 'Spokane', tier: 'regional' },
        ],
      },
    ],
  },
  {
    countryCode: 'GB',
    states: [
      {
        code: 'GB-ENG',
        name: 'England',
        cities: [
          { name: 'London', tier: 'metro' },
          { name: 'Manchester', tier: 'major' },
          { name: 'Birmingham', tier: 'major' },
          { name: 'Bristol', tier: 'regional' },
        ],
      },
      {
        code: 'GB-SCT',
        name: 'Scotland',
        cities: [
          { name: 'Edinburgh', tier: 'metro' },
          { name: 'Glasgow', tier: 'major' },
        ],
      },
      {
        code: 'GB-WLS',
        name: 'Wales',
        cities: [
          { name: 'Cardiff', tier: 'major' },
          { name: 'Swansea', tier: 'regional' },
        ],
      },
    ],
  },
  {
    countryCode: 'CA',
    states: [
      {
        code: 'CA-ON',
        name: 'Ontario',
        cities: [
          { name: 'Toronto', tier: 'metro' },
          { name: 'Ottawa', tier: 'major' },
          { name: 'Mississauga', tier: 'major' },
        ],
      },
      {
        code: 'CA-BC',
        name: 'British Columbia',
        cities: [
          { name: 'Vancouver', tier: 'metro' },
          { name: 'Victoria', tier: 'regional' },
        ],
      },
      {
        code: 'CA-QC',
        name: 'Quebec',
        cities: [
          { name: 'Montreal', tier: 'metro' },
          { name: 'Quebec City', tier: 'major' },
        ],
      },
    ],
  },
  {
    countryCode: 'AU',
    states: [
      {
        code: 'AU-NSW',
        name: 'New South Wales',
        cities: [
          { name: 'Sydney', tier: 'metro' },
          { name: 'Newcastle', tier: 'regional' },
        ],
      },
      {
        code: 'AU-VIC',
        name: 'Victoria',
        cities: [
          { name: 'Melbourne', tier: 'metro' },
          { name: 'Geelong', tier: 'regional' },
        ],
      },
      {
        code: 'AU-QLD',
        name: 'Queensland',
        cities: [
          { name: 'Brisbane', tier: 'metro' },
          { name: 'Gold Coast', tier: 'major' },
        ],
      },
    ],
  },
  {
    countryCode: 'DE',
    states: [
      {
        code: 'DE-BY',
        name: 'Bavaria',
        cities: [
          { name: 'Munich', tier: 'metro' },
          { name: 'Nuremberg', tier: 'major' },
        ],
      },
      {
        code: 'DE-BE',
        name: 'Berlin',
        cities: [{ name: 'Berlin', tier: 'metro' }],
      },
      {
        code: 'DE-HH',
        name: 'Hamburg',
        cities: [{ name: 'Hamburg', tier: 'metro' }],
      },
    ],
  },
  {
    countryCode: 'SG',
    states: [
      {
        code: 'SG-CR',
        name: 'Central Region',
        cities: [{ name: 'Singapore', tier: 'metro' }],
      },
    ],
  },
  {
    countryCode: 'AE',
    states: [
      {
        code: 'AE-DU',
        name: 'Dubai',
        cities: [{ name: 'Dubai', tier: 'metro' }],
      },
      {
        code: 'AE-AZ',
        name: 'Abu Dhabi',
        cities: [{ name: 'Abu Dhabi', tier: 'metro' }],
      },
    ],
  },
];

export function getStatesForCountry(countryCode: string): StateNode[] {
  const code = countryCode.trim().toUpperCase();
  return GEO_HIERARCHY.find((c) => c.countryCode === code)?.states ?? [];
}

export function getCitiesForState(countryCode: string, stateName: string): CityNode[] {
  const states = getStatesForCountry(countryCode);
  const norm = stateName.trim().toLowerCase();
  return states.find((s) => s.name.toLowerCase() === norm || s.code.toLowerCase() === norm)?.cities ?? [];
}

export function getAllCitiesForCountries(countryCodes: string[]): Array<{
  countryCode: string;
  stateName: string;
  cityName: string;
}> {
  const results: Array<{ countryCode: string; stateName: string; cityName: string }> = [];
  for (const code of countryCodes) {
    const states = getStatesForCountry(code);
    for (const s of states) {
      for (const c of s.cities) {
        results.push({ countryCode: code.toUpperCase(), stateName: s.name, cityName: c.name });
      }
    }
  }
  return results;
}

export function findCountryOfState(stateName: string): string | null {
  const norm = stateName.trim().toLowerCase();
  for (const tree of GEO_HIERARCHY) {
    if (tree.states.some((s) => s.name.toLowerCase() === norm || s.code.toLowerCase() === norm)) {
      return tree.countryCode;
    }
  }
  return null;
}

export function findStateOfCity(cityName: string, countryCode?: string): { countryCode: string; stateName: string } | null {
  const norm = cityName.trim().toLowerCase();
  const trees = countryCode
    ? GEO_HIERARCHY.filter((t) => t.countryCode === countryCode.toUpperCase())
    : GEO_HIERARCHY;
  for (const tree of trees) {
    for (const state of tree.states) {
      if (state.cities.some((c) => c.name.toLowerCase() === norm)) {
        return { countryCode: tree.countryCode, stateName: state.name };
      }
    }
  }
  return null;
}

export interface GeoValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Strictly validates Country -> State -> City parent-child relationships.
 * Prevents impossible combinations such as selecting India + Texas or Maharashtra + Seattle.
 */
export function validateGeoHierarchy(target: {
  countries: string[];
  states?: string[];
  cities?: string[];
  isWorldwide?: boolean;
}): GeoValidationResult {
  const errors: string[] = [];
  const countries = Array.from(new Set((target.countries || []).map((c) => c.toUpperCase())));
  const states = Array.from(new Set((target.states || []).map((s) => s.trim()).filter(Boolean)));
  const cities = Array.from(new Set((target.cities || []).map((c) => c.trim()).filter(Boolean)));

  if (!target.isWorldwide && countries.length === 0) {
    errors.push('Select at least one target country or enable Worldwide distribution.');
    return { valid: false, errors };
  }

  if (target.isWorldwide) {
    return { valid: true, errors: [] };
  }

  const countrySet = new Set(countries);

  for (const state of states) {
    const owner = findCountryOfState(state);
    if (owner && !countrySet.has(owner)) {
      errors.push(`State/Province "${state}" belongs to ${getCountryByCode(owner).name}, which is not in the selected countries.`);
    } else if (!owner) {
      // Allow custom state names only when a single country is selected and country has no preset tree
      const hasTree = countries.some((c) => getStatesForCountry(c).length > 0);
      if (hasTree && countries.length > 0 && getStatesForCountry(countries[0]).length > 0) {
        errors.push(`Unrecognized state/province "${state}" for selected country list.`);
      }
    }
  }

  const stateSet = new Set(states.map((s) => s.toLowerCase()));

  for (const city of cities) {
    const loc = findStateOfCity(city);
    if (loc) {
      if (!countrySet.has(loc.countryCode)) {
        errors.push(`City "${city}" belongs to ${getCountryByCode(loc.countryCode).name}, which is not in the selected countries.`);
      } else if (states.length > 0 && !stateSet.has(loc.stateName.toLowerCase())) {
        errors.push(`City "${city}" belongs to ${loc.stateName}, which is not in the selected states.`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function getLocationDisplayLabel(target: {
  countries: string[];
  states?: string[];
  cities?: string[];
  isWorldwide?: boolean;
}): string {
  if (target.isWorldwide) return 'Worldwide';
  const countries = Array.from(new Set((target.countries || []).map((c) => c.toUpperCase())));
  const states = (target.states || []).filter(Boolean);
  const cities = (target.cities || []).filter(Boolean);

  if (countries.length === 0) return 'Unrestricted';

  const cInfo = getCountryByCode(countries[0]);
  if (cities.length === 1 && states.length === 1 && countries.length === 1) {
    return `${cInfo.flag} ${cInfo.name} · ${states[0]} · ${cities[0]}`;
  }
  if (cities.length > 0 && countries.length === 1) {
    const citySummary = cities.length <= 2 ? cities.join(', ') : `${cities[0]} +${cities.length - 1} cities`;
    const statePart = states.length === 1 ? ` · ${states[0]}` : '';
    return `${cInfo.flag} ${cInfo.name}${statePart} · ${citySummary}`;
  }
  if (states.length > 0 && countries.length === 1) {
    const stateSummary = states.length <= 2 ? states.join(', ') : `${states[0]} +${states.length - 1} states`;
    return `${cInfo.flag} ${cInfo.name} · ${stateSummary}`;
  }
  if (countries.length === 1) {
    return `${cInfo.flag} ${cInfo.name}`;
  }
  return `${countries.slice(0, 2).map((c) => getCountryByCode(c).flag).join(' ')} ${countries.length} countries`;
}
