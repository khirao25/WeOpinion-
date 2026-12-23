import type { CountryInfo } from '../types';
import { GLOBAL_CATEGORIES } from './categories';

export type CountryEntryType = 'sovereign' | 'territory' | 'special_area';

export interface ExtendedCountryInfo extends CountryInfo {
  entityType: CountryEntryType;
}

/**
 * Helper to derive Unicode flag emoji from an ISO 3166-1 alpha-2 code.
 */
function isoFlag(code: string): string {
  const upper = code.toUpperCase();
  if (upper.length !== 2) return '🌐';
  return String.fromCodePoint(
    127397 + upper.charCodeAt(0),
    127397 + upper.charCodeAt(1)
  );
}

type RawCountryTuple = [
  code: string,
  name: string,
  region: CountryInfo['region'],
  currency: string,
  taxLabel: string,
  taxRate: number,
  entityType?: CountryEntryType
];

/**
 * Comprehensive ISO 3166-1 alpha-2 directory distinguishing sovereign nations,
 * dependent territories, and special administrative areas (~205 entries).
 * NOTE: Sub-national State/Province & City datasets are maintained incrementally
 * in `src/data/geography.ts` (licensed GeoNames/administrative imports are
 * required for complete worldwide village/city coverage).
 */
const RAW_COUNTRIES: RawCountryTuple[] = [
  // Asia
  ['IN', 'India', 'Asia', 'INR', 'GST (18%)', 0.18],
  ['CN', 'China', 'Asia', 'CNY', 'VAT (13%)', 0.13],
  ['JP', 'Japan', 'Asia', 'JPY', 'CT (10%)', 0.10],
  ['KR', 'South Korea', 'Asia', 'KRW', 'VAT (10%)', 0.10],
  ['KP', 'North Korea', 'Asia', 'KPW', 'Tax (0%)', 0.0],
  ['SG', 'Singapore', 'Asia', 'SGD', 'GST (9%)', 0.09],
  ['ID', 'Indonesia', 'Asia', 'IDR', 'VAT (11%)', 0.11],
  ['MY', 'Malaysia', 'Asia', 'MYR', 'SST (8%)', 0.08],
  ['PH', 'Philippines', 'Asia', 'PHP', 'VAT (12%)', 0.12],
  ['TH', 'Thailand', 'Asia', 'THB', 'VAT (7%)', 0.07],
  ['VN', 'Vietnam', 'Asia', 'VND', 'VAT (10%)', 0.10],
  ['BD', 'Bangladesh', 'Asia', 'BDT', 'VAT (15%)', 0.15],
  ['PK', 'Pakistan', 'Asia', 'PKR', 'GST (18%)', 0.18],
  ['LK', 'Sri Lanka', 'Asia', 'LKR', 'VAT (18%)', 0.18],
  ['NP', 'Nepal', 'Asia', 'NPR', 'VAT (13%)', 0.13],
  ['BT', 'Bhutan', 'Asia', 'BTN', 'Sales Tax (10%)', 0.10],
  ['MV', 'Maldives', 'Asia', 'MVR', 'GST (8%)', 0.08],
  ['MM', 'Myanmar', 'Asia', 'MMK', 'CT (5%)', 0.05],
  ['KH', 'Cambodia', 'Asia', 'KHR', 'VAT (10%)', 0.10],
  ['LA', 'Laos', 'Asia', 'LAK', 'VAT (10%)', 0.10],
  ['BN', 'Brunei', 'Asia', 'BND', 'Tax (0%)', 0.0],
  ['TL', 'Timor-Leste', 'Asia', 'USD', 'Sales Tax (2.5%)', 0.025],
  ['MN', 'Mongolia', 'Asia', 'MNT', 'VAT (10%)', 0.10],
  ['KZ', 'Kazakhstan', 'Asia', 'KZT', 'VAT (12%)', 0.12],
  ['UZ', 'Uzbekistan', 'Asia', 'UZS', 'VAT (12%)', 0.12],
  ['KG', 'Kyrgyzstan', 'Asia', 'KGS', 'VAT (12%)', 0.12],
  ['TJ', 'Tajikistan', 'Asia', 'TJS', 'VAT (14%)', 0.14],
  ['TM', 'Turkmenistan', 'Asia', 'TMT', 'VAT (15%)', 0.15],
  ['AF', 'Afghanistan', 'Asia', 'AFN', 'BRT (4%)', 0.04],
  ['AM', 'Armenia', 'Asia', 'AMD', 'VAT (20%)', 0.20],
  ['AZ', 'Azerbaijan', 'Asia', 'AZN', 'VAT (18%)', 0.18],
  ['GE', 'Georgia', 'Asia', 'GEL', 'VAT (18%)', 0.18],
  ['HK', 'Hong Kong SAR', 'Asia', 'HKD', 'Tax (0%)', 0.0, 'special_area'],
  ['MO', 'Macao SAR', 'Asia', 'MOP', 'Tax (0%)', 0.0, 'special_area'],
  ['TW', 'Taiwan', 'Asia', 'TWD', 'VAT (5%)', 0.05, 'special_area'],

  // Middle East
  ['AE', 'United Arab Emirates', 'Middle East', 'AED', 'VAT (5%)', 0.05],
  ['SA', 'Saudi Arabia', 'Middle East', 'SAR', 'VAT (15%)', 0.15],
  ['QA', 'Qatar', 'Middle East', 'QAR', 'Tax (0%)', 0.0],
  ['KW', 'Kuwait', 'Middle East', 'KWD', 'Tax (0%)', 0.0],
  ['BH', 'Bahrain', 'Middle East', 'BHD', 'VAT (10%)', 0.10],
  ['OM', 'Oman', 'Middle East', 'OMR', 'VAT (5%)', 0.05],
  ['IL', 'Israel', 'Middle East', 'ILS', 'VAT (17%)', 0.17],
  ['JO', 'Jordan', 'Middle East', 'JOD', 'GST (16%)', 0.16],
  ['LB', 'Lebanon', 'Middle East', 'LBP', 'VAT (11%)', 0.11],
  ['IQ', 'Iraq', 'Middle East', 'IQD', 'Tax (0%)', 0.0],
  ['IR', 'Iran', 'Middle East', 'IRR', 'VAT (10%)', 0.10],
  ['SY', 'Syria', 'Middle East', 'SYP', 'Tax (5%)', 0.05],
  ['YE', 'Yemen', 'Middle East', 'YER', 'GST (5%)', 0.05],
  ['TR', 'Turkey', 'Middle East', 'TRY', 'KDV (20%)', 0.20],
  ['CY', 'Cyprus', 'Middle East', 'EUR', 'VAT (19%)', 0.19],
  ['PS', 'Palestine', 'Middle East', 'ILS', 'VAT (16%)', 0.16, 'special_area'],

  // Europe
  ['GB', 'United Kingdom', 'Europe', 'GBP', 'VAT (20%)', 0.20],
  ['DE', 'Germany', 'Europe', 'EUR', 'VAT (19%)', 0.19],
  ['FR', 'France', 'Europe', 'EUR', 'VAT (20%)', 0.20],
  ['IT', 'Italy', 'Europe', 'EUR', 'VAT (22%)', 0.22],
  ['ES', 'Spain', 'Europe', 'EUR', 'VAT (21%)', 0.21],
  ['PT', 'Portugal', 'Europe', 'EUR', 'VAT (23%)', 0.23],
  ['NL', 'Netherlands', 'Europe', 'EUR', 'VAT (21%)', 0.21],
  ['BE', 'Belgium', 'Europe', 'EUR', 'VAT (21%)', 0.21],
  ['LU', 'Luxembourg', 'Europe', 'EUR', 'VAT (17%)', 0.17],
  ['CH', 'Switzerland', 'Europe', 'CHF', 'VAT (8.1%)', 0.081],
  ['AT', 'Austria', 'Europe', 'EUR', 'VAT (20%)', 0.20],
  ['IE', 'Ireland', 'Europe', 'EUR', 'VAT (23%)', 0.23],
  ['SE', 'Sweden', 'Europe', 'SEK', 'VAT (25%)', 0.25],
  ['NO', 'Norway', 'Europe', 'NOK', 'VAT (25%)', 0.25],
  ['DK', 'Denmark', 'Europe', 'DKK', 'VAT (25%)', 0.25],
  ['FI', 'Finland', 'Europe', 'EUR', 'VAT (25.5%)', 0.255],
  ['IS', 'Iceland', 'Europe', 'ISK', 'VAT (24%)', 0.24],
  ['PL', 'Poland', 'Europe', 'PLN', 'VAT (23%)', 0.23],
  ['CZ', 'Czechia', 'Europe', 'CZK', 'VAT (21%)', 0.21],
  ['SK', 'Slovakia', 'Europe', 'EUR', 'VAT (23%)', 0.23],
  ['HU', 'Hungary', 'Europe', 'HUF', 'VAT (27%)', 0.27],
  ['RO', 'Romania', 'Europe', 'RON', 'VAT (19%)', 0.19],
  ['BG', 'Bulgaria', 'Europe', 'BGN', 'VAT (20%)', 0.20],
  ['GR', 'Greece', 'Europe', 'EUR', 'VAT (24%)', 0.24],
  ['HR', 'Croatia', 'Europe', 'EUR', 'VAT (25%)', 0.25],
  ['SI', 'Slovenia', 'Europe', 'EUR', 'VAT (22%)', 0.22],
  ['RS', 'Serbia', 'Europe', 'RSD', 'VAT (20%)', 0.20],
  ['BA', 'Bosnia and Herzegovina', 'Europe', 'BAM', 'VAT (17%)', 0.17],
  ['ME', 'Montenegro', 'Europe', 'EUR', 'VAT (21%)', 0.21],
  ['MK', 'North Macedonia', 'Europe', 'MKD', 'VAT (18%)', 0.18],
  ['AL', 'Albania', 'Europe', 'ALL', 'VAT (20%)', 0.20],
  ['UA', 'Ukraine', 'Europe', 'UAH', 'VAT (20%)', 0.20],
  ['BY', 'Belarus', 'Europe', 'BYN', 'VAT (20%)', 0.20],
  ['MD', 'Moldova', 'Europe', 'MDL', 'VAT (20%)', 0.20],
  ['RU', 'Russia', 'Europe', 'RUB', 'VAT (20%)', 0.20],
  ['EE', 'Estonia', 'Europe', 'EUR', 'VAT (22%)', 0.22],
  ['LV', 'Latvia', 'Europe', 'EUR', 'VAT (21%)', 0.21],
  ['LT', 'Lithuania', 'Europe', 'EUR', 'VAT (21%)', 0.21],
  ['MT', 'Malta', 'Europe', 'EUR', 'VAT (18%)', 0.18],
  ['AD', 'Andorra', 'Europe', 'EUR', 'IGI (4.5%)', 0.045],
  ['MC', 'Monaco', 'Europe', 'EUR', 'VAT (20%)', 0.20],
  ['SM', 'San Marino', 'Europe', 'EUR', 'Tax (17%)', 0.17],
  ['LI', 'Liechtenstein', 'Europe', 'CHF', 'VAT (8.1%)', 0.081],
  ['VA', 'Vatican City', 'Europe', 'EUR', 'Tax (0%)', 0.0],
  ['GI', 'Gibraltar', 'Europe', 'GIP', 'Tax (0%)', 0.0, 'territory'],
  ['FO', 'Faroe Islands', 'Europe', 'DKK', 'VAT (25%)', 0.25, 'territory'],
  ['GL', 'Greenland', 'Europe', 'DKK', 'Tax (0%)', 0.0, 'territory'],
  ['JE', 'Jersey', 'Europe', 'GBP', 'GST (5%)', 0.05, 'territory'],
  ['GG', 'Guernsey', 'Europe', 'GBP', 'Tax (0%)', 0.0, 'territory'],
  ['IM', 'Isle of Man', 'Europe', 'GBP', 'VAT (20%)', 0.20, 'territory'],

  // North America & Caribbean
  ['US', 'United States', 'North America', 'USD', 'Sales Tax (8%)', 0.08],
  ['CA', 'Canada', 'North America', 'CAD', 'GST/HST (13%)', 0.13],
  ['MX', 'Mexico', 'North America', 'MXN', 'IVA (16%)', 0.16],
  ['GT', 'Guatemala', 'North America', 'GTQ', 'IVA (12%)', 0.12],
  ['BZ', 'Belize', 'North America', 'BZD', 'GST (12.5%)', 0.125],
  ['HN', 'Honduras', 'North America', 'HNL', 'ISV (15%)', 0.15],
  ['SV', 'El Salvador', 'North America', 'USD', 'IVA (13%)', 0.13],
  ['NI', 'Nicaragua', 'North America', 'NIO', 'IVA (15%)', 0.15],
  ['CR', 'Costa Rica', 'North America', 'CRC', 'IVA (13%)', 0.13],
  ['PA', 'Panama', 'North America', 'PAB', 'ITBMS (7%)', 0.07],
  ['CU', 'Cuba', 'North America', 'CUP', 'Tax (10%)', 0.10],
  ['DO', 'Dominican Republic', 'North America', 'DOP', 'ITBIS (18%)', 0.18],
  ['HT', 'Haiti', 'North America', 'HTG', 'TCA (10%)', 0.10],
  ['JM', 'Jamaica', 'North America', 'JMD', 'GCT (15%)', 0.15],
  ['BS', 'Bahamas', 'North America', 'BSD', 'VAT (10%)', 0.10],
  ['BB', 'Barbados', 'North America', 'BBD', 'VAT (17.5%)', 0.175],
  ['TT', 'Trinidad and Tobago', 'North America', 'TTD', 'VAT (12.5%)', 0.125],
  ['LC', 'Saint Lucia', 'North America', 'XCD', 'VAT (12.5%)', 0.125],
  ['GD', 'Grenada', 'North America', 'XCD', 'VAT (15%)', 0.15],
  ['VC', 'Saint Vincent & Grenadines', 'North America', 'XCD', 'VAT (16%)', 0.16],
  ['AG', 'Antigua and Barbuda', 'North America', 'XCD', 'ABST (15%)', 0.15],
  ['DM', 'Dominica', 'North America', 'XCD', 'VAT (15%)', 0.15],
  ['KN', 'Saint Kitts and Nevis', 'North America', 'XCD', 'VAT (17%)', 0.17],
  ['PR', 'Puerto Rico', 'North America', 'USD', 'IVU (11.5%)', 0.115, 'territory'],
  ['BM', 'Bermuda', 'North America', 'BMD', 'Tax (0%)', 0.0, 'territory'],
  ['KY', 'Cayman Islands', 'North America', 'KYD', 'Tax (0%)', 0.0, 'territory'],
  ['AW', 'Aruba', 'North America', 'AWG', 'BBO (7%)', 0.07, 'territory'],
  ['CW', 'Curaçao', 'North America', 'ANG', 'OB (6%)', 0.06, 'territory'],

  // South America
  ['BR', 'Brazil', 'South America', 'BRL', 'Tax (12%)', 0.12],
  ['AR', 'Argentina', 'South America', 'ARS', 'IVA (21%)', 0.21],
  ['CO', 'Colombia', 'South America', 'COP', 'IVA (19%)', 0.19],
  ['CL', 'Chile', 'South America', 'CLP', 'IVA (19%)', 0.19],
  ['PE', 'Peru', 'South America', 'PEN', 'IGV (18%)', 0.18],
  ['EC', 'Ecuador', 'South America', 'USD', 'IVA (15%)', 0.15],
  ['VE', 'Venezuela', 'South America', 'VES', 'IVA (16%)', 0.16],
  ['UY', 'Uruguay', 'South America', 'UYU', 'IVA (22%)', 0.22],
  ['PY', 'Paraguay', 'South America', 'PYG', 'IVA (10%)', 0.10],
  ['BO', 'Bolivia', 'South America', 'BOB', 'IVA (13%)', 0.13],
  ['GY', 'Guyana', 'South America', 'GYD', 'VAT (14%)', 0.14],
  ['SR', 'Suriname', 'South America', 'SRD', 'VAT (10%)', 0.10],
  ['GF', 'French Guiana', 'South America', 'EUR', 'Tax (0%)', 0.0, 'territory'],
  ['FK', 'Falkland Islands', 'South America', 'FKP', 'Tax (0%)', 0.0, 'territory'],

  // Africa
  ['ZA', 'South Africa', 'Africa', 'ZAR', 'VAT (15%)', 0.15],
  ['NG', 'Nigeria', 'Africa', 'NGN', 'VAT (7.5%)', 0.075],
  ['KE', 'Kenya', 'Africa', 'KES', 'VAT (16%)', 0.16],
  ['EG', 'Egypt', 'Africa', 'EGP', 'VAT (14%)', 0.14],
  ['MA', 'Morocco', 'Africa', 'MAD', 'TVA (20%)', 0.20],
  ['DZ', 'Algeria', 'Africa', 'DZD', 'TVA (19%)', 0.19],
  ['TN', 'Tunisia', 'Africa', 'TND', 'TVA (19%)', 0.19],
  ['LY', 'Libya', 'Africa', 'LYD', 'Tax (0%)', 0.0],
  ['GH', 'Ghana', 'Africa', 'GHS', 'VAT (15%)', 0.15],
  ['ET', 'Ethiopia', 'Africa', 'ETB', 'VAT (15%)', 0.15],
  ['TZ', 'Tanzania', 'Africa', 'TZS', 'VAT (18%)', 0.18],
  ['UG', 'Uganda', 'Africa', 'UGX', 'VAT (18%)', 0.18],
  ['RW', 'Rwanda', 'Africa', 'RWF', 'VAT (18%)', 0.18],
  ['SN', 'Senegal', 'Africa', 'XOF', 'TVA (18%)', 0.18],
  ['CI', 'Côte d’Ivoire', 'Africa', 'XOF', 'TVA (18%)', 0.18],
  ['CM', 'Cameroon', 'Africa', 'XAF', 'TVA (19.25%)', 0.1925],
  ['AO', 'Angola', 'Africa', 'AOA', 'IVA (14%)', 0.14],
  ['MZ', 'Mozambique', 'Africa', 'MZN', 'IVA (16%)', 0.16],
  ['ZW', 'Zimbabwe', 'Africa', 'ZWL', 'VAT (15%)', 0.15],
  ['ZM', 'Zambia', 'Africa', 'ZMW', 'VAT (16%)', 0.16],
  ['BW', 'Botswana', 'Africa', 'BWP', 'VAT (14%)', 0.14],
  ['NA', 'Namibia', 'Africa', 'NAD', 'VAT (15%)', 0.15],
  ['MU', 'Mauritius', 'Africa', 'MUR', 'VAT (15%)', 0.15],
  ['SC', 'Seychelles', 'Africa', 'SCR', 'VAT (15%)', 0.15],
  ['MG', 'Madagascar', 'Africa', 'MGA', 'TVA (20%)', 0.20],
  ['CD', 'DR Congo', 'Africa', 'CDF', 'TVA (16%)', 0.16],
  ['CG', 'Republic of the Congo', 'Africa', 'XAF', 'TVA (18%)', 0.18],
  ['GA', 'Gabon', 'Africa', 'XAF', 'TVA (18%)', 0.18],
  ['SD', 'Sudan', 'Africa', 'SDG', 'VAT (17%)', 0.17],
  ['SS', 'South Sudan', 'Africa', 'SSP', 'Tax (10%)', 0.10],
  ['SO', 'Somalia', 'Africa', 'SOS', 'Tax (5%)', 0.05],
  ['ML', 'Mali', 'Africa', 'XOF', 'TVA (18%)', 0.18],
  ['BF', 'Burkina Faso', 'Africa', 'XOF', 'TVA (18%)', 0.18],
  ['NE', 'Niger', 'Africa', 'XOF', 'TVA (19%)', 0.19],
  ['TD', 'Chad', 'Africa', 'XAF', 'TVA (18%)', 0.18],
  ['MR', 'Mauritania', 'Africa', 'MRU', 'TVA (16%)', 0.16],
  ['GM', 'Gambia', 'Africa', 'GMD', 'VAT (15%)', 0.15],
  ['GN', 'Guinea', 'Africa', 'GNF', 'TVA (18%)', 0.18],
  ['SL', 'Sierra Leone', 'Africa', 'SLE', 'GST (15%)', 0.15],
  ['LR', 'Liberia', 'Africa', 'LRD', 'GST (10%)', 0.10],
  ['TG', 'Togo', 'Africa', 'XOF', 'TVA (18%)', 0.18],
  ['BJ', 'Benin', 'Africa', 'XOF', 'TVA (18%)', 0.18],
  ['MW', 'Malawi', 'Africa', 'MWK', 'VAT (16.5%)', 0.165],
  ['LS', 'Lesotho', 'Africa', 'LSL', 'VAT (15%)', 0.15],
  ['SZ', 'Eswatini', 'Africa', 'SZL', 'VAT (15%)', 0.15],
  ['BI', 'Burundi', 'Africa', 'BIF', 'TVA (18%)', 0.18],
  ['DJ', 'Djibouti', 'Africa', 'DJF', 'TVA (10%)', 0.10],
  ['ER', 'Eritrea', 'Africa', 'ERN', 'Tax (5%)', 0.05],
  ['CV', 'Cabo Verde', 'Africa', 'CVE', 'IVA (15%)', 0.15],
  ['ST', 'São Tomé and Príncipe', 'Africa', 'STN', 'VAT (15%)', 0.15],
  ['GQ', 'Equatorial Guinea', 'Africa', 'XAF', 'IVA (15%)', 0.15],
  ['CF', 'Central African Republic', 'Africa', 'XAF', 'TVA (19%)', 0.19],
  ['KM', 'Comoros', 'Africa', 'KMF', 'Tax (10%)', 0.10],
  ['GW', 'Guinea-Bissau', 'Africa', 'XOF', 'IVA (17%)', 0.17],
  ['RE', 'Réunion', 'Africa', 'EUR', 'TVA (8.5%)', 0.085, 'territory'],

  // Oceania
  ['AU', 'Australia', 'Oceania', 'AUD', 'GST (10%)', 0.10],
  ['NZ', 'New Zealand', 'Oceania', 'NZD', 'GST (15%)', 0.15],
  ['PG', 'Papua New Guinea', 'Oceania', 'PGK', 'GST (10%)', 0.10],
  ['FJ', 'Fiji', 'Oceania', 'FJD', 'VAT (15%)', 0.15],
  ['SB', 'Solomon Islands', 'Oceania', 'SBD', 'Goods Tax (10%)', 0.10],
  ['VU', 'Vanuatu', 'Oceania', 'VUV', 'VAT (15%)', 0.15],
  ['WS', 'Samoa', 'Oceania', 'WST', 'VAGST (15%)', 0.15],
  ['TO', 'Tonga', 'Oceania', 'TOP', 'CT (15%)', 0.15],
  ['KI', 'Kiribati', 'Oceania', 'AUD', 'VAT (12.5%)', 0.125],
  ['FM', 'Micronesia', 'Oceania', 'USD', 'Tax (0%)', 0.0],
  ['MH', 'Marshall Islands', 'Oceania', 'USD', 'Tax (0%)', 0.0],
  ['PW', 'Palau', 'Oceania', 'USD', 'PGST (10%)', 0.10],
  ['NR', 'Nauru', 'Oceania', 'AUD', 'Tax (0%)', 0.0],
  ['TV', 'Tuvalu', 'Oceania', 'AUD', 'CT (7%)', 0.07],
  ['NC', 'New Caledonia', 'Oceania', 'XPF', 'TGC (11%)', 0.11, 'territory'],
  ['PF', 'French Polynesia', 'Oceania', 'XPF', 'TVA (16%)', 0.16, 'territory'],
  ['GU', 'Guam', 'Oceania', 'USD', 'GRT (5%)', 0.05, 'territory'],
];

export const EXTENDED_COUNTRIES: ExtendedCountryInfo[] = RAW_COUNTRIES.map(
  ([code, name, region, currency, taxLabel, taxRate, entityType = 'sovereign']) => ({
    code,
    name,
    flag: isoFlag(code),
    region,
    currency,
    taxLabel,
    taxRate,
    entityType,
  })
);

export const COUNTRIES: CountryInfo[] = EXTENDED_COUNTRIES;

export const COUNTRY_MAP = new Map<string, ExtendedCountryInfo>(
  EXTENDED_COUNTRIES.map((c) => [c.code, c])
);

export const SOVEREIGN_COUNTRY_COUNT = EXTENDED_COUNTRIES.filter((c) => c.entityType === 'sovereign').length;
export const TERRITORY_COUNT = EXTENDED_COUNTRIES.filter((c) => c.entityType !== 'sovereign').length;

export function getCountryByCode(code: string): ExtendedCountryInfo {
  return (
    COUNTRY_MAP.get(code.toUpperCase()) ?? {
      code: 'IN',
      name: 'India',
      flag: isoFlag('IN'),
      region: 'Asia',
      currency: 'INR',
      taxLabel: 'GST (18%)',
      taxRate: 0.18,
      entityType: 'sovereign',
    }
  );
}

export function searchCountries(query: string): ExtendedCountryInfo[] {
  const q = query.trim().toLowerCase();
  if (!q) return EXTENDED_COUNTRIES;
  return EXTENDED_COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.region.toLowerCase().includes(q) ||
      c.entityType.toLowerCase().includes(q)
  );
}

/**
 * Backward-compatible list derived from the full 42-category global taxonomy.
 */
export const POLL_CATEGORIES: string[] = GLOBAL_CATEGORIES.filter((c) => !c.archived).map(
  (c) => c.name
);
