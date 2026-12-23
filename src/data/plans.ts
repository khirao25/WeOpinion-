import type { AdminRole, PlatformConfig } from '../types';
import { COUNTRIES } from './countries';
import { SUPPORTED_LANGUAGES } from './languages';

export const ADMIN_ROLE_CATALOG: Array<{
  role: AdminRole;
  title: string;
  scope: string;
  permissions: string[];
}> = [
  {
    role: 'master_super_admin',
    title: 'Master Super Admin',
    scope: 'Unrestricted platform authority & emergency kill switches',
    permissions: ['All modules', 'Emergency controls', 'Pricing & tax', 'Admin role grants', 'Audit logs'],
  },
  {
    role: 'technical_admin',
    title: 'Technical Admin',
    scope: 'Infrastructure, API readiness, AI model config & security rules',
    permissions: ['AI config', 'System health', 'Rate limits', 'Security logs'],
  },
  {
    role: 'finance_admin',
    title: 'Finance Admin',
    scope: 'Revenue, invoices, tax rates, discounts & refunds',
    permissions: ['Transactions', 'Pricing config', 'Coupons', 'Tax overrides'],
  },
  {
    role: 'verification_admin',
    title: 'Verification Admin',
    scope: 'Company, brand, institution & advertiser KYC document checks',
    permissions: ['Verify organizations', 'Request info', 'Reject applications', 'Badge management'],
  },
  {
    role: 'content_moderator',
    title: 'Content Moderator',
    scope: 'Reports, commercial-content violations & safety queue',
    permissions: ['Moderation queue', 'Remove polls', 'Hide comments', 'Escalate users'],
  },
  {
    role: 'business_admin',
    title: 'Business Admin',
    scope: 'Commercial accounts, poll credits & enterprise plans',
    permissions: ['Company directory', 'Grant credits', 'Suspend publishing'],
  },
  {
    role: 'advertiser_admin',
    title: 'Advertiser Admin',
    scope: 'Ad campaigns, link safety reviews & sponsored placements',
    permissions: ['Approve ads', 'Pause campaigns', 'CTA domain review'],
  },
  {
    role: 'analytics_admin',
    title: 'Analytics Admin',
    scope: 'Aggregate research benchmarks, privacy floors & PDF reports',
    permissions: ['Global metrics', 'Privacy thresholds', 'Export reports'],
  },
  {
    role: 'support_admin',
    title: 'Support Admin',
    scope: 'Account recovery, location disputes & user inquiries',
    permissions: ['Read profiles', 'Reset status notes', 'Flag tickets'],
  },
];

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  privacyThresholdMinVotes: 5,
  crossSegmentPrivacyMultiplier: 2,
  enabledCountries: COUNTRIES.map((c) => c.code),
  enabledLanguages: SUPPORTED_LANGUAGES.map((l) => l.code),
  allowedPollDurations: [7, 10, 14, 21, 30],
  minPollDays: 7,
  maxPollDays: 30,
  socialSharingEnabled: true,
  emergencyControls: {
    disablePollPublishing: false,
    disableVoting: false,
    pauseCompanyPublishing: false,
    pauseAdvertising: false,
    suspendPayments: false,
    allowIndividualForeignTargeting: false,
    restrictedCountries: [],
    restrictedStates: [],
  },
  aiConfig: {
    defaultModel: 'gemini-helium',
    moderationThreshold: 65,
    autoSummaryEnabled: true,
    allowIndividualAiTools: true,
    maxPromptLength: 600,
  },
  individualPlans: [
    {
      id: 'FREE',
      name: 'Free',
      audience: 'For everyday citizens & voices',
      monthlyPriceUsd: 0,
      annualPriceUsd: 0,
      monthlyPollLimit: 5,
      maxCountries: 1,
      worldwideAllowed: false,
      maxDurationDays: 7,
      aiAccess: false,
      advancedAnalytics: false,
      pdfExportLevel: 'basic',
      features: [
        'Registered country, state, or city audience only',
        'Non-commercial opinion polls only',
        'Up to 5 polls per month',
        'Verified voting and live results',
        'Basic PDF summary report',
      ],
    },
    {
      id: 'PREMIUM',
      name: 'Premium',
      audience: 'For active creators & community leads',
      monthlyPriceUsd: 9,
      annualPriceUsd: 84,
      monthlyPollLimit: 30,
      maxCountries: 5,
      worldwideAllowed: false,
      maxDurationDays: 30,
      aiAccess: true,
      advancedAnalytics: true,
      pdfExportLevel: 'advanced',
      features: [
        'Enhanced state & city analytics within registered country',
        'Up to 30 polls per month',
        'AI Poll Generator & Writing Assistant',
        'Aggregate demographic insights (consent-gated)',
        'Multi-page PDF reports',
      ],
    },
    {
      id: 'GLOBAL',
      name: 'Global',
      audience: 'For international voices & publishers',
      monthlyPriceUsd: 24,
      annualPriceUsd: 228,
      monthlyPollLimit: 100,
      maxCountries: 25,
      worldwideAllowed: true,
      maxDurationDays: 90,
      aiAccess: true,
      advancedAnalytics: true,
      pdfExportLevel: 'research',
      features: [
        'Expanded multi-region reach (when enabled by Super Admin)',
        'AI Opinion Intelligence & comment sentiment',
        'Up to 100 polls per month',
        'Geographic & demographic research PDFs',
        'Priority moderation review',
      ],
    },
    {
      id: 'PROFESSIONAL',
      name: 'Professional / Research',
      audience: 'For analysts, journalists & researchers',
      monthlyPriceUsd: 59,
      annualPriceUsd: 564,
      monthlyPollLimit: -1,
      maxCountries: -1,
      worldwideAllowed: true,
      maxDurationDays: 365,
      aiAccess: true,
      advancedAnalytics: true,
      pdfExportLevel: 'research',
      features: [
        'Unlimited non-commercial research polls',
        'Cross-segment aggregate reports (privacy-suppressed)',
        'Full AI Research & Sentiment suite',
        'Historical trend benchmarks',
        'Executive PDF research exports',
      ],
    },
  ],
  companyPricing: {
    baseSingleCountryUsd: 49,
    companyBaseFeeUsd: 49,
    brandBaseFeeUsd: 69,
    advertiserBaseFeeUsd: 89,
    countryTargetingFeeUsd: 25,
    stateTargetingFeeUsd: 12,
    cityTargetingFeeUsd: 8,
    additionalCountryUsd: 19,
    additionalStateUsd: 9,
    additionalCityUsd: 5,
    worldwideDistributionUsd: 199,
    featuredPromotionUsd: 79,
    extendedDurationUsd: 29,
    advancedAnalyticsUsd: 39,
    aiResearchReportUsd: 49,
    defaultTaxRate: 0.18,
    allowPromotionalDiscounts: true,
    currency: 'USD',
  },
};

export function formatCurrency(amountUsd: number, currency = 'USD'): string {
  if (amountUsd === 0) return 'Free';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amountUsd % 1 === 0 ? 0 : 2,
  }).format(amountUsd);
}
