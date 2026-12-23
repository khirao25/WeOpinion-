import type {
  AccountRole,
  CombinedGeoDemoRow,
  CountryVoteStat,
  DemographicCountRow,
  EmergencyControls,
  GeoCityVoteStat,
  GeoStateVoteStat,
  GeoTarget,
  IndividualPlanId,
  PlatformConfig,
  Poll,
  PriceQuote,
  ShareMetadata,
  TeamMember,
  UserProfile,
} from '../types';
import { getCountryByCode } from '../data/countries';
import { validateGeoHierarchy } from '../data/geography';

export const POLL_ALLOWED_DURATIONS: readonly number[] = [7, 10, 14, 21, 30];
export const MIN_POLL_DAYS = 7;
export const MAX_POLL_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Validates requested poll duration strictly within [7, 30] days and allowed presets.
 */
export function validatePollDuration(
  days: number,
  allowedDurations: readonly number[] = POLL_ALLOWED_DURATIONS
): { valid: boolean; normalizedDays: number; reason?: string } {
  const numeric = Number(days);
  if (!Number.isFinite(numeric) || !Number.isInteger(numeric)) {
    return {
      valid: false,
      normalizedDays: MIN_POLL_DAYS,
      reason: `Poll duration must be a whole number between ${MIN_POLL_DAYS} and ${MAX_POLL_DAYS} days.`,
    };
  }
  if (numeric < MIN_POLL_DAYS) {
    return {
      valid: false,
      normalizedDays: MIN_POLL_DAYS,
      reason: `Minimum poll duration is ${MIN_POLL_DAYS} days.`,
    };
  }
  if (numeric > MAX_POLL_DAYS) {
    return {
      valid: false,
      normalizedDays: MAX_POLL_DAYS,
      reason: `Maximum poll duration is strictly ${MAX_POLL_DAYS} days.`,
    };
  }
  if (!allowedDurations.includes(numeric)) {
    return {
      valid: false,
      normalizedDays: MIN_POLL_DAYS,
      reason: `Allowed poll durations are ${allowedDurations.join(', ')} days.`,
    };
  }
  return { valid: true, normalizedDays: numeric };
}

/**
 * Server-UTC effective status check enforcing the hard 30-day maximum lifetime from createdAt.
 */
export function computePollEffectiveStatus(
  poll: Pick<Poll, 'status' | 'createdAt' | 'closesAt'>,
  nowMs: number = Date.now()
): Poll['status'] {
  if (
    poll.status === 'closed' ||
    poll.status === 'deactivated' ||
    poll.status === 'rejected' ||
    poll.status === 'suspended' ||
    poll.status === 'draft' ||
    poll.status === 'pending_payment' ||
    poll.status === 'pending_moderation' ||
    poll.status === 'pending_review'
  ) {
    return poll.status;
  }

  const createdMs = new Date(poll.createdAt).getTime();
  const closesMs = new Date(poll.closesAt).getTime();
  const hardCapMs = Number.isFinite(createdMs) ? createdMs + MAX_POLL_DAYS * MS_PER_DAY : closesMs;
  const effectiveEndMs = Math.min(
    Number.isFinite(closesMs) ? closesMs : hardCapMs,
    hardCapMs
  );

  if (Number.isFinite(effectiveEndMs) && nowMs >= effectiveEndMs) {
    return 'closed';
  }
  return poll.status;
}

export function getEffectiveClosingIso(createdAtIso: string, durationDays: number): string {
  const startMs = new Date(createdAtIso).getTime();
  const baseMs = Number.isFinite(startMs) ? startMs : Date.now();
  const safeDays = Math.min(MAX_POLL_DAYS, Math.max(MIN_POLL_DAYS, Math.round(durationDays)));
  return new Date(baseMs + safeDays * MS_PER_DAY).toISOString();
}

/**
 * Strict permission check for downloading full PDF reports & viewing private demographic datasets.
 * Ordinary visitors can see public poll stats, NEVER downloadable full reports or demographic cross-tabs.
 */
export function canDownloadPollReport(
  user: Pick<UserProfile, 'uid' | 'role' | 'email' | 'suspended'> | null | undefined,
  poll: Pick<Poll, 'creatorId'>,
  teamMembers: TeamMember[] = []
): { allowed: boolean; reason: string } {
  if (!user) {
    return {
      allowed: false,
      reason: 'Public visitors can view live summary results only. Sign in as the poll creator or authorized analyst to export PDF reports.',
    };
  }
  if (user.suspended) {
    return {
      allowed: false,
      reason: 'Suspended accounts cannot export analytical reports.',
    };
  }
  if (user.role === 'admin') {
    return { allowed: true, reason: 'Platform admin access authorized.' };
  }
  if (poll.creatorId === user.uid) {
    return { allowed: true, reason: 'Poll creator report export authorized.' };
  }
  const emailLower = (user.email || '').trim().toLowerCase();
  const teamMatch = teamMembers.find(
    (m) =>
      m.status === 'active' &&
      m.email.trim().toLowerCase() === emailLower &&
      (m.permission === 'owner' || m.permission === 'analyst' || m.permission === 'report_viewer')
  );
  if (teamMatch) {
    return { allowed: true, reason: `Authorized team member (${teamMatch.permission}).` };
  }
  return {
    allowed: false,
    reason: 'Downloadable PDF reports and demographic cross-segments are restricted strictly to the poll creator, authorized team analysts, and platform admins.',
  };
}

/**
 * Builds canonical & platform-specific social share URLs pointing to the poll's SSR preview endpoint.
 */
export function buildShareMetadata(
  poll: Pick<Poll, 'id' | 'title' | 'question' | 'totalVotes'>,
  origin: string
): ShareMetadata {
  const cleanOrigin = origin.replace(/\/+$/, '');
  const canonicalUrl = `${cleanOrigin}/?poll=${encodeURIComponent(poll.id)}`;
  const shareUrl = `${cleanOrigin}/share/${encodeURIComponent(poll.id)}`;
  const ogImageUrl = `${cleanOrigin}/api/share/og-image/${encodeURIComponent(poll.id)}.svg`;
  const shareText = `${poll.title} — ${poll.question} (${poll.totalVotes.toLocaleString('en-US')} votes on WEOPINION)`;
  const encUrl = encodeURIComponent(shareUrl);
  const encText = encodeURIComponent(shareText);

  return {
    canonicalUrl,
    shareUrl,
    ogImageUrl,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encText}&url=${encUrl}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encUrl}`,
    telegram: `https://t.me/share/url?url=${encUrl}&text=${encText}`,
    reddit: `https://www.reddit.com/submit?url=${encUrl}&title=${encodeURIComponent(poll.title)}`,
  };
}

export interface DistributionCheckResult {
  allowed: boolean;
  requiresUpgrade: boolean;
  requiresCompanyPayment: boolean;
  reason: string;
  lockedCountries: string[];
  recommendedPlan?: IndividualPlanId;
}

/**
 * Helper to extract a normalized hierarchical GeoTarget from any poll.
 */
export function getPollGeoTarget(poll: Pick<Poll, 'geoTarget' | 'distributionCountries' | 'distributionStates' | 'distributionCities' | 'isWorldwide'>): GeoTarget {
  if (poll.geoTarget) {
    return {
      countries: Array.from(new Set(poll.geoTarget.countries.map((c) => c.toUpperCase()))),
      states: Array.from(new Set((poll.geoTarget.states || []).filter(Boolean))),
      cities: Array.from(new Set((poll.geoTarget.cities || []).filter(Boolean))),
      isWorldwide: Boolean(poll.geoTarget.isWorldwide),
    };
  }
  return {
    countries: Array.from(new Set((poll.distributionCountries || []).map((c) => c.toUpperCase()))),
    states: Array.from(new Set((poll.distributionStates || []).filter(Boolean))),
    cities: Array.from(new Set((poll.distributionCities || []).filter(Boolean))),
    isWorldwide: Boolean(poll.isWorldwide),
  };
}

/**
 * Strict hierarchical geographic eligibility check.
 * Enforces Country -> State/Province -> City across feed, search, direct links, and voting.
 */
export function isUserInGeoTarget(
  userLocation: { countryCode: string; stateProvince?: string; city?: string } | null | undefined,
  geoTarget: GeoTarget,
  emergencyControls?: EmergencyControls
): { allowed: boolean; reason?: string } {
  if (!userLocation?.countryCode) {
    return { allowed: false, reason: 'Register your location to access geographically targeted polls.' };
  }
  const userCountry = userLocation.countryCode.trim().toUpperCase();
  const userState = (userLocation.stateProvince || '').trim().toLowerCase();
  const userCity = (userLocation.city || '').trim().toLowerCase();

  if (emergencyControls?.restrictedCountries?.map((c) => c.toUpperCase()).includes(userCountry)) {
    return {
      allowed: false,
      reason: `Poll participation in ${getCountryByCode(userCountry).name} is temporarily restricted by platform administration.`,
    };
  }
  if (
    userState &&
    emergencyControls?.restrictedStates?.map((s) => s.trim().toLowerCase()).includes(userState)
  ) {
    return {
      allowed: false,
      reason: `Poll participation in ${userLocation.stateProvince} is temporarily restricted by platform administration.`,
    };
  }

  if (geoTarget.isWorldwide) {
    return { allowed: true };
  }

  const targetCountries = geoTarget.countries.map((c) => c.toUpperCase());
  if (!targetCountries.includes(userCountry)) {
    const names = targetCountries.map((c) => getCountryByCode(c).name).join(', ');
    return {
      allowed: false,
      reason: `This poll is restricted to audiences in ${names}.`,
    };
  }

  const targetStates = (geoTarget.states || []).map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (targetStates.length > 0 && (!userState || !targetStates.includes(userState))) {
    return {
      allowed: false,
      reason: `This poll is restricted to state/province: ${geoTarget.states.join(', ')}.`,
    };
  }

  const targetCities = (geoTarget.cities || []).map((c) => c.trim().toLowerCase()).filter(Boolean);
  if (targetCities.length > 0 && (!userCity || !targetCities.includes(userCity))) {
    return {
      allowed: false,
      reason: `This poll is restricted to city: ${geoTarget.cities.join(', ')}.`,
    };
  }

  return { allowed: true };
}

/**
 * Strict Individual User geographic rule:
 * Registered country + optional registered state + optional registered city ONLY.
 * Blocks foreign countries and Worldwide distribution unless Super Admin overrides policy.
 */
export function evaluateIndividualGeoPermission(
  user: Pick<UserProfile, 'countryCode' | 'stateProvince' | 'city'>,
  geoTarget: GeoTarget,
  allowGlobalOverride = false
): DistributionCheckResult {
  const regCountry = user.countryCode.toUpperCase();
  const regState = (user.stateProvince || '').trim().toLowerCase();
  const regCity = (user.city || '').trim().toLowerCase();

  const hierarchyCheck = validateGeoHierarchy(geoTarget);
  if (!hierarchyCheck.valid) {
    return {
      allowed: false,
      requiresUpgrade: false,
      requiresCompanyPayment: false,
      reason: hierarchyCheck.errors[0],
      lockedCountries: [],
    };
  }

  if (allowGlobalOverride) {
    return {
      allowed: true,
      requiresUpgrade: false,
      requiresCompanyPayment: false,
      reason: 'Super Admin override permits multi-country individual targeting.',
      lockedCountries: [],
    };
  }

  if (geoTarget.isWorldwide) {
    return {
      allowed: false,
      requiresUpgrade: true,
      requiresCompanyPayment: false,
      reason: 'Worldwide distribution is unavailable to Individual accounts. Only your registered country, state, or city is allowed.',
      lockedCountries: ['WORLDWIDE'],
      recommendedPlan: 'GLOBAL',
    };
  }

  const foreign = geoTarget.countries.map((c) => c.toUpperCase()).filter((c) => c !== regCountry);
  if (foreign.length > 0) {
    return {
      allowed: false,
      requiresUpgrade: true,
      requiresCompanyPayment: false,
      reason: `Individual accounts can only publish within their registered country (${getCountryByCode(regCountry).name}). Switch to a verified Company or Brand account for foreign markets.`,
      lockedCountries: foreign,
      recommendedPlan: 'PREMIUM',
    };
  }

  const invalidStates = (geoTarget.states || []).filter((s) => s.trim().toLowerCase() !== regState);
  if (regState && invalidStates.length > 0) {
    return {
      allowed: false,
      requiresUpgrade: true,
      requiresCompanyPayment: false,
      reason: `Individual accounts can only target their registered state/province (${user.stateProvince}).`,
      lockedCountries: invalidStates,
    };
  }

  const invalidCities = (geoTarget.cities || []).filter((c) => c.trim().toLowerCase() !== regCity);
  if (regCity && invalidCities.length > 0) {
    return {
      allowed: false,
      requiresUpgrade: true,
      requiresCompanyPayment: false,
      reason: `Individual accounts can only target their registered city (${user.city}).`,
      lockedCountries: invalidCities,
    };
  }

  return {
    allowed: true,
    requiresUpgrade: false,
    requiresCompanyPayment: false,
    reason: 'Eligible under free non-commercial Individual publishing rules.',
    lockedCountries: [],
  };
}

/**
 * Commercial-content detection for Individual accounts.
 * Prohibits product sales, affiliate URLs, brand promotions, and paid sponsorships.
 */
const COMMERCIAL_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\b(buy now|shop now|order now|limited time offer|flash sale|discount code|promo code|coupon code|flat \d+% off|% off)\b/i, label: 'Sales or discount promotion language' },
  { pattern: /\b(affiliate|referral link|use my code|click link in bio|dm to buy|book your slot|book now|starting at \$|₹\d+\s*only)\b/i, label: 'Affiliate or commercial selling phrase' },
  { pattern: /\b(sponsored by|paid partnership|brand collaboration|advertis(e|ement)|hire our agency|our new product launch)\b/i, label: 'Sponsored or brand advertising content' },
  { pattern: /(amzn\.to|bit\.ly\/|ref=|aff_id=|utm_campaign=sale|shopify\.com\/products)/i, label: 'Commercial or affiliate URL pattern' },
];

export function detectCommercialContent(params: {
  title?: string;
  question?: string;
  description?: string;
  hasCommercialLink?: boolean;
  commercialUrl?: string;
}): { flagged: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (params.hasCommercialLink || (params.commercialUrl && params.commercialUrl.trim().length > 0)) {
    reasons.push('Commercial purchase, product, or promotional links require an approved Company, Brand, or Advertiser account.');
  }
  const combined = `${params.title || ''} ${params.question || ''} ${params.description || ''} ${params.commercialUrl || ''}`;
  for (const rule of COMMERCIAL_PATTERNS) {
    if (rule.pattern.test(combined)) {
      reasons.push(rule.label);
    }
  }
  return { flagged: reasons.length > 0, reasons: Array.from(new Set(reasons)) };
}

/**
 * Legacy wrapper preserved for backward compatibility with existing views & tests.
 */
export function evaluateDistributionPermission(params: {
  role: AccountRole;
  planId: IndividualPlanId;
  registeredCountry: string;
  registeredState?: string;
  registeredCity?: string;
  selectedCountries: string[];
  selectedStates?: string[];
  selectedCities?: string[];
  isWorldwide: boolean;
  pollCredits?: number;
  config: PlatformConfig;
}): DistributionCheckResult {
  const {
    role,
    registeredCountry,
    registeredState = '',
    registeredCity = '',
    selectedCountries,
    selectedStates = [],
    selectedCities = [],
    isWorldwide,
    pollCredits = 0,
    config,
  } = params;

  if (role === 'admin') {
    return {
      allowed: true,
      requiresUpgrade: false,
      requiresCompanyPayment: false,
      reason: 'Master Super Admin override active.',
      lockedCountries: [],
    };
  }

  const geoTarget: GeoTarget = {
    countries: Array.from(new Set(selectedCountries.map((c) => c.toUpperCase()))),
    states: Array.from(new Set(selectedStates.filter(Boolean))),
    cities: Array.from(new Set(selectedCities.filter(Boolean))),
    isWorldwide,
  };

  if (role === 'company' || role === 'brand' || role === 'advertiser') {
    const hierarchy = validateGeoHierarchy(geoTarget);
    if (!hierarchy.valid) {
      return {
        allowed: false,
        requiresUpgrade: false,
        requiresCompanyPayment: true,
        reason: hierarchy.errors[0],
        lockedCountries: [],
      };
    }
    if (
      pollCredits > 0 &&
      !isWorldwide &&
      geoTarget.countries.length <= 1 &&
      geoTarget.states.length === 0 &&
      geoTarget.cities.length === 0
    ) {
      return {
        allowed: true,
        requiresUpgrade: false,
        requiresCompanyPayment: false,
        reason: 'Eligible for 1 included commercial poll credit.',
        lockedCountries: [],
      };
    }
    return {
      allowed: true,
      requiresUpgrade: false,
      requiresCompanyPayment: true,
      reason: 'Company, brand, and advertiser polls require server-verified payment before publication.',
      lockedCountries: [],
    };
  }

  return evaluateIndividualGeoPermission(
    { countryCode: registeredCountry, stateProvince: registeredState, city: registeredCity },
    geoTarget,
    config.emergencyControls.allowIndividualForeignTargeting
  );
}

export interface PricingQuoteInput {
  role: AccountRole;
  billingCountryCode: string;
  selectedCountries: string[];
  selectedStates?: string[];
  selectedCities?: string[];
  isWorldwide: boolean;
  durationDays?: number;
  includeFeatured?: boolean;
  includeExtendedDuration?: boolean;
  includeAdvancedAnalytics?: boolean;
  includeAiReport?: boolean;
  promoCode?: string;
}

/**
 * Full itemized commercial quote with separate base fees for Company, Brand, and Advertiser,
 * plus Country / State / City / Additional region / Worldwide / Duration / Add-ons / Discount / Tax.
 */
export function calculateCompanyPollQuote(
  input: PricingQuoteInput,
  config: PlatformConfig
): PriceQuote {
  const pricing = config.companyPricing;
  const country = getCountryByCode(input.billingCountryCode);
  const uniqueCountries = Array.from(new Set(input.selectedCountries.map((c) => c.toUpperCase())));
  const uniqueStates = Array.from(new Set((input.selectedStates || []).filter(Boolean)));
  const uniqueCities = Array.from(new Set((input.selectedCities || []).filter(Boolean)));

  const lineItems: { label: string; amountUsd: number }[] = [];

  // Role-specific commercial base fee
  const baseFee =
    input.role === 'advertiser'
      ? pricing.advertiserBaseFeeUsd
      : input.role === 'brand'
      ? pricing.brandBaseFeeUsd
      : pricing.companyBaseFeeUsd;
  const roleLabel =
    input.role === 'advertiser'
      ? 'Advertiser'
      : input.role === 'brand'
      ? 'Brand'
      : 'Company';
  lineItems.push({ label: `${roleLabel} commercial poll base fee`, amountUsd: baseFee });

  if (input.isWorldwide) {
    lineItems.push({
      label: 'Worldwide distribution reach',
      amountUsd: pricing.worldwideDistributionUsd,
    });
  } else {
    if (uniqueCountries.length > 0) {
      lineItems.push({
        label: `Primary country targeting (${getCountryByCode(uniqueCountries[0]).name})`,
        amountUsd: pricing.countryTargetingFeeUsd,
      });
    }
    const extraCountries = Math.max(0, uniqueCountries.length - 1);
    if (extraCountries > 0) {
      lineItems.push({
        label: `Additional countries (${extraCountries} × $${pricing.additionalCountryUsd})`,
        amountUsd: extraCountries * pricing.additionalCountryUsd,
      });
    }
    if (uniqueStates.length > 0) {
      lineItems.push({
        label: 'State / province targeting setup',
        amountUsd: pricing.stateTargetingFeeUsd,
      });
      const extraStates = Math.max(0, uniqueStates.length - 1);
      if (extraStates > 0) {
        lineItems.push({
          label: `Additional states (${extraStates} × $${pricing.additionalStateUsd})`,
          amountUsd: extraStates * pricing.additionalStateUsd,
        });
      }
    }
    if (uniqueCities.length > 0) {
      lineItems.push({
        label: 'City-level geo-fencing setup',
        amountUsd: pricing.cityTargetingFeeUsd,
      });
      const extraCities = Math.max(0, uniqueCities.length - 1);
      if (extraCities > 0) {
        lineItems.push({
          label: `Additional cities (${extraCities} × $${pricing.additionalCityUsd})`,
          amountUsd: extraCities * pricing.additionalCityUsd,
        });
      }
    }
  }

  if (input.includeFeatured) {
    lineItems.push({ label: 'Featured feed placement', amountUsd: pricing.featuredPromotionUsd });
  }
  if (input.includeExtendedDuration || (input.durationDays && input.durationDays > 30)) {
    lineItems.push({ label: 'Extended duration (up to 90 days)', amountUsd: pricing.extendedDurationUsd });
  }
  if (input.includeAdvancedAnalytics) {
    lineItems.push({ label: 'Advanced geographic & demographic analytics', amountUsd: pricing.advancedAnalyticsUsd });
  }
  if (input.includeAiReport) {
    lineItems.push({ label: 'AI research executive PDF report', amountUsd: pricing.aiResearchReportUsd });
  }

  const subtotalUsd = roundMoney(lineItems.reduce((sum, item) => sum + item.amountUsd, 0));

  let discountUsd = 0;
  if (
    pricing.allowPromotionalDiscounts &&
    input.promoCode &&
    input.promoCode.trim().toUpperCase() === 'WEOPINION10'
  ) {
    discountUsd = roundMoney(subtotalUsd * 0.1);
  }

  const taxableBase = Math.max(0, subtotalUsd - discountUsd);
  const taxRate = country.taxRate ?? pricing.defaultTaxRate;
  const taxUsd = roundMoney(taxableBase * taxRate);
  const totalUsd = roundMoney(taxableBase + taxUsd);

  return {
    currency: pricing.currency,
    lineItems,
    subtotalUsd,
    discountUsd,
    taxLabel: country.taxLabel,
    taxRate,
    taxUsd,
    totalUsd,
  };
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Strict hierarchical feed engine:
 * Users outside a poll's Country -> State -> City target MUST NOT see it in feed, explore, or search.
 */
export function rankFeedPolls(
  polls: Poll[],
  userCountry: string,
  followedIds: string[],
  mode: 'for_you' | 'country' | 'worldwide' | 'trending' | 'latest' | 'saved',
  savedPollIds: string[] = [],
  categoryFilter = 'All',
  searchQuery = '',
  userState = '',
  userCity = '',
  emergencyControls?: EmergencyControls
): Poll[] {
  const code = userCountry.toUpperCase();
  const q = searchQuery.trim().toLowerCase();

  let filtered = polls.filter((p) => p.status === 'published' || p.status === 'closed');

  // Strict geo-visibility filter applied uniformly across discovery modes
  filtered = filtered.filter((p) =>
    isUserInGeoTarget(
      { countryCode: code, stateProvince: userState, city: userCity },
      getPollGeoTarget(p),
      emergencyControls
    ).allowed
  );

  if (categoryFilter && categoryFilter !== 'All') {
    filtered = filtered.filter((p) => p.category === categoryFilter);
  }

  if (q) {
    filtered = filtered.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.question.toLowerCase().includes(q) ||
        p.creatorName.toLowerCase().includes(q) ||
        p.hashtags.some((h) => h.toLowerCase().includes(q)) ||
        (p.distributionCities || []).some((c) => c.toLowerCase().includes(q)) ||
        (p.distributionStates || []).some((s) => s.toLowerCase().includes(q))
    );
  }

  if (mode === 'country') {
    filtered = filtered.filter((p) => !p.isWorldwide && p.distributionCountries.includes(code));
  } else if (mode === 'worldwide') {
    filtered = filtered.filter((p) => p.isWorldwide);
  } else if (mode === 'saved') {
    filtered = filtered.filter((p) => savedPollIds.includes(p.id));
  }

  return [...filtered].sort((a, b) => {
    if (mode === 'trending') return b.totalVotes - a.totalVotes;
    if (mode === 'latest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    const score = (p: Poll): number => {
      let s = 0;
      const gt = getPollGeoTarget(p);
      if (gt.cities.length > 0 && userCity) s += 650;
      else if (gt.states.length > 0 && userState) s += 560;
      else if (gt.countries.includes(code) && !gt.isWorldwide && gt.countries.length === 1) s += 500;
      else if (gt.countries.includes(code) && !gt.isWorldwide) s += 400;
      else if (gt.isWorldwide) s += 250;
      if (followedIds.includes(p.creatorId)) s += 150;
      s += Math.min(200, Math.log10(p.totalVotes + 1) * 50);
      return s;
    };
    return score(b) - score(a);
  });
}

export interface OptionResultRow {
  id: string;
  label: string;
  votes: number;
  percentage: number;
  isLeading: boolean;
}

export function computePollResults(poll: Poll): {
  totalVotes: number;
  rows: OptionResultRow[];
  leadingOption: OptionResultRow | null;
} {
  const totalVotes = poll.options.reduce((sum, o) => sum + Math.max(0, o.votes), 0);
  const maxVotes = Math.max(0, ...poll.options.map((o) => o.votes));
  const rows: OptionResultRow[] = poll.options.map((o) => {
    const safeVotes = Math.max(0, o.votes);
    const pct = totalVotes > 0 ? roundMoney((safeVotes / totalVotes) * 100) : 0;
    return {
      id: o.id,
      label: o.label,
      votes: safeVotes,
      percentage: pct,
      isLeading: totalVotes > 0 && safeVotes === maxVotes,
    };
  });
  const leadingOption = rows.find((r) => r.isLeading) ?? null;
  return { totalVotes, rows, leadingOption };
}

/**
 * Privacy threshold suppression for geographic country/state/city buckets.
 */
export function applyGeoPrivacyThreshold(
  geoStats: CountryVoteStat[],
  minThreshold = 5
): { visible: CountryVoteStat[]; suppressedCount: number; suppressedVotes: number } {
  const visible: CountryVoteStat[] = [];
  let suppressedCount = 0;
  let suppressedVotes = 0;

  for (const row of geoStats) {
    if (row.votes >= minThreshold) visible.push(row);
    else if (row.votes > 0) {
      suppressedCount += 1;
      suppressedVotes += row.votes;
    }
  }
  visible.sort((a, b) => b.votes - a.votes);
  return { visible, suppressedCount, suppressedVotes };
}

export function applyNamedStatThreshold<T extends { votes: number }>(
  rows: T[],
  minThreshold = 5
): { visible: T[]; suppressedCount: number; suppressedVotes: number } {
  const visible: T[] = [];
  let suppressedCount = 0;
  let suppressedVotes = 0;
  for (const row of rows) {
    if (row.votes >= minThreshold) visible.push(row);
    else if (row.votes > 0) {
      suppressedCount += 1;
      suppressedVotes += row.votes;
    }
  }
  visible.sort((a, b) => b.votes - a.votes);
  return { visible, suppressedCount, suppressedVotes };
}

/**
 * Stronger privacy floor for combined cross-segments (City × Age × Gender).
 */
export function applyCombinedPrivacyThreshold(
  rows: CombinedGeoDemoRow[],
  minThreshold = 5,
  multiplier = 2
): {
  visible: CombinedGeoDemoRow[];
  suppressedCount: number;
  suppressedVotes: number;
  effectiveThreshold: number;
} {
  const effectiveThreshold = Math.max(minThreshold, Math.round(minThreshold * multiplier));
  const result = applyNamedStatThreshold(rows, effectiveThreshold);
  return { ...result, effectiveThreshold };
}

export function filterAggregateDemographicRows(
  rows: DemographicCountRow[] | undefined,
  minThreshold = 5
): { visible: DemographicCountRow[]; suppressedCount: number; suppressedVotes: number } {
  return applyNamedStatThreshold(rows ?? [], minThreshold);
}

export function filterStateStats(
  rows: GeoStateVoteStat[] | undefined,
  minThreshold = 5
): { visible: GeoStateVoteStat[]; suppressedCount: number; suppressedVotes: number } {
  return applyNamedStatThreshold(rows ?? [], minThreshold);
}

export function filterCityStats(
  rows: GeoCityVoteStat[] | undefined,
  minThreshold = 5
): { visible: GeoCityVoteStat[]; suppressedCount: number; suppressedVotes: number } {
  return applyNamedStatThreshold(rows ?? [], minThreshold);
}

export function validateExternalUrl(rawUrl: string): {
  valid: boolean;
  sanitizedUrl?: string;
  domain?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'URL is required.' };
  }
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return { valid: false, error: 'Unsafe URL scheme rejected.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Enter a valid full URL starting with https://' };
  }
  if (parsed.protocol !== 'https:') {
    return { valid: false, error: 'Commercial links must use HTTPS.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('10.') ||
    host.startsWith('192.168.') ||
    host.startsWith('169.254.') ||
    host.endsWith('.local')
  ) {
    return { valid: false, error: 'Private or loopback addresses are not permitted.' };
  }
  const suspiciousPatterns = ['free-gift-card', 'phish', 'malware', 'crypto-double', 'verify-password-now'];
  if (suspiciousPatterns.some((pat) => lower.includes(pat))) {
    return { valid: false, error: 'URL flagged by link safety check.' };
  }
  return {
    valid: true,
    sanitizedUrl: parsed.toString(),
    domain: host.replace(/^www\./, ''),
  };
}

export function validateVoteEligibility(
  user: UserProfile | null,
  poll: Poll,
  optionId: string,
  emergencyControls?: EmergencyControls
): { eligible: boolean; reason?: string } {
  if (emergencyControls?.disableVoting) {
    return { eligible: false, reason: 'Voting is temporarily paused platform-wide by administration.' };
  }
  if (!user) {
    return { eligible: false, reason: 'Please sign in to cast a verified vote.' };
  }
  if (user.suspended) {
    return { eligible: false, reason: 'This account is suspended from voting.' };
  }
  if (!user.emailVerified) {
    return { eligible: false, reason: 'Verify your email address before voting.' };
  }
  const effectiveStatus = computePollEffectiveStatus(poll);
  if (effectiveStatus === 'closed') {
    return { eligible: false, reason: 'This poll has closed and no longer accepts votes.' };
  }
  if (effectiveStatus !== 'published' && effectiveStatus !== 'active') {
    return { eligible: false, reason: 'This poll is not open for voting.' };
  }
  const hasOption = poll.options.some((o) => o.id === optionId);
  if (!hasOption) {
    return { eligible: false, reason: 'Selected option does not belong to this poll.' };
  }
  const geoCheck = isUserInGeoTarget(
    { countryCode: user.countryCode, stateProvince: user.stateProvince, city: user.city },
    getPollGeoTarget(poll),
    emergencyControls
  );
  if (!geoCheck.allowed) {
    return { eligible: false, reason: geoCheck.reason };
  }
  return { eligible: true };
}
