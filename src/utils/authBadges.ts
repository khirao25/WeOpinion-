export type BadgeCategoryKey =
  | 'individual'
  | 'company'
  | 'brand'
  | 'government'
  | 'ngo'
  | 'financial'
  | 'political'
  | 'education'
  | 'healthcare'
  | 'news'
  | 'research'
  | 'entertainment'
  | 'technology'
  | 'environment'
  | 'innovation'
  | 'advertiser'
  | 'personnel';

export type VerificationLevel =
  | 'email_verified'
  | 'mobile_verified'
  | 'individual_verified'
  | 'organization_verified'
  | 'official_government'
  | 'verified_personnel'
  | 'verified_advertiser';

export interface BadgeSpec {
  key: BadgeCategoryKey;
  label: string;
  shortLabel: string;
  hex: string;
  lightClass: string;
  darkClass: string;
  ringClass: string;
  description: string;
}

export const BADGE_SPECS: Record<BadgeCategoryKey, BadgeSpec> = {
  individual: {
    key: 'individual',
    label: 'Verified Individual',
    shortLabel: 'Verified',
    hex: '#64748B',
    lightClass: 'bg-slate-100 text-slate-700 border-slate-300',
    darkClass: 'dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-600',
    ringClass: 'text-slate-500 dark:text-slate-300',
    description: 'Completed email & mobile OTP verification as an individual citizen.',
  },
  company: {
    key: 'company',
    label: 'Verified Company',
    shortLabel: 'Company',
    hex: '#1E3A8A',
    lightClass: 'bg-blue-950/10 text-blue-900 border-blue-800/40',
    darkClass: 'dark:bg-blue-950/80 dark:text-blue-200 dark:border-blue-600/60',
    ringClass: 'text-blue-900 dark:text-blue-300',
    description: 'Manually verified registered business entity.',
  },
  brand: {
    key: 'brand',
    label: 'Verified Brand',
    shortLabel: 'Brand',
    hex: '#7C3AED',
    lightClass: 'bg-purple-50 text-purple-800 border-purple-300',
    darkClass: 'dark:bg-purple-950/70 dark:text-purple-200 dark:border-purple-600/60',
    ringClass: 'text-purple-700 dark:text-purple-300',
    description: 'Verified commercial consumer brand account.',
  },
  government: {
    key: 'government',
    label: 'Official Government',
    shortLabel: 'Official Gov',
    hex: '#2563EB',
    lightClass: 'bg-blue-50 text-blue-700 border-blue-300',
    darkClass: 'dark:bg-blue-900/70 dark:text-blue-100 dark:border-blue-400/60',
    ringClass: 'text-blue-600 dark:text-blue-300',
    description: 'Manually verified government agency, department, or public authority.',
  },
  ngo: {
    key: 'ngo',
    label: 'Verified NGO',
    shortLabel: 'NGO',
    hex: '#16A34A',
    lightClass: 'bg-green-50 text-green-800 border-green-300',
    darkClass: 'dark:bg-green-950/70 dark:text-green-200 dark:border-green-600/60',
    ringClass: 'text-green-700 dark:text-green-300',
    description: 'Verified non-governmental, charity, or social welfare organization.',
  },
  financial: {
    key: 'financial',
    label: 'Verified Financial Institution',
    shortLabel: 'Financial',
    hex: '#0D9488',
    lightClass: 'bg-teal-50 text-teal-800 border-teal-300',
    darkClass: 'dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-500/60',
    ringClass: 'text-teal-700 dark:text-teal-300',
    description: 'Verified banking, finance, or regulated financial institution.',
  },
  political: {
    key: 'political',
    label: 'Verified Political Organization',
    shortLabel: 'Political',
    hex: '#EA580C',
    lightClass: 'bg-orange-50 text-orange-800 border-orange-300',
    darkClass: 'dark:bg-orange-950/70 dark:text-orange-200 dark:border-orange-500/60',
    ringClass: 'text-orange-600 dark:text-orange-300',
    description: 'Verified political party, campaign, or policy group with mandatory disclosures.',
  },
  education: {
    key: 'education',
    label: 'Verified Education',
    shortLabel: 'Education',
    hex: '#4F46E5',
    lightClass: 'bg-indigo-50 text-indigo-800 border-indigo-300',
    darkClass: 'dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-500/60',
    ringClass: 'text-indigo-600 dark:text-indigo-300',
    description: 'Verified school, college, university, or educational institution.',
  },
  healthcare: {
    key: 'healthcare',
    label: 'Verified Healthcare',
    shortLabel: 'Healthcare',
    hex: '#0891B2',
    lightClass: 'bg-cyan-50 text-cyan-800 border-cyan-300',
    darkClass: 'dark:bg-cyan-950/70 dark:text-cyan-200 dark:border-cyan-500/60',
    ringClass: 'text-cyan-700 dark:text-cyan-300',
    description: 'Verified hospital, clinic, public health, or pharmaceutical entity.',
  },
  news: {
    key: 'news',
    label: 'Verified News Agency',
    shortLabel: 'News',
    hex: '#DC2626',
    lightClass: 'bg-red-50 text-red-800 border-red-300',
    darkClass: 'dark:bg-red-950/70 dark:text-red-200 dark:border-red-500/60',
    ringClass: 'text-red-600 dark:text-red-300',
    description: 'Verified newsroom, broadcaster, or independent journalism collective.',
  },
  research: {
    key: 'research',
    label: 'Verified Research',
    shortLabel: 'Research',
    hex: '#6D28D9',
    lightClass: 'bg-violet-50 text-violet-800 border-violet-300',
    darkClass: 'dark:bg-violet-950/70 dark:text-violet-200 dark:border-violet-500/60',
    ringClass: 'text-violet-700 dark:text-violet-300',
    description: 'Verified research institute or academic laboratory.',
  },
  entertainment: {
    key: 'entertainment',
    label: 'Verified Entertainment',
    shortLabel: 'Entertainment',
    hex: '#DB2777',
    lightClass: 'bg-pink-50 text-pink-800 border-pink-300',
    darkClass: 'dark:bg-pink-950/70 dark:text-pink-200 dark:border-pink-500/60',
    ringClass: 'text-pink-600 dark:text-pink-300',
    description: 'Verified entertainment company, film, or music studio.',
  },
  technology: {
    key: 'technology',
    label: 'Verified Technology',
    shortLabel: 'Tech / AI',
    hex: '#06B6D4',
    lightClass: 'bg-sky-50 text-sky-800 border-sky-300',
    darkClass: 'dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-500/60',
    ringClass: 'text-sky-600 dark:text-cyan-300',
    description: 'Verified AI, software, or technology organization.',
  },
  environment: {
    key: 'environment',
    label: 'Verified Environment',
    shortLabel: 'Environment',
    hex: '#059669',
    lightClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    darkClass: 'dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-500/60',
    ringClass: 'text-emerald-600 dark:text-emerald-300',
    description: 'Verified climate, conservation, or environmental organization.',
  },
  innovation: {
    key: 'innovation',
    label: 'Verified Innovation',
    shortLabel: 'Space / Robotics',
    hex: '#0284C7',
    lightClass: 'bg-blue-50 text-blue-800 border-blue-400',
    darkClass: 'dark:bg-blue-950/80 dark:text-sky-200 dark:border-sky-400/70',
    ringClass: 'text-blue-500 dark:text-sky-300',
    description: 'Verified space technology, aerospace, or robotics organization.',
  },
  advertiser: {
    key: 'advertiser',
    label: 'Verified Advertiser',
    shortLabel: 'Advertiser',
    hex: '#D97706',
    lightClass: 'bg-amber-50 text-amber-800 border-amber-300',
    darkClass: 'dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-500/60',
    ringClass: 'text-amber-600 dark:text-amber-300',
    description: 'Verified commercial advertiser authorized for paid promotions.',
  },
  personnel: {
    key: 'personnel',
    label: 'Verified Organization Personnel',
    shortLabel: 'Affiliated',
    hex: '#475569',
    lightClass: 'bg-slate-100 text-slate-800 border-blue-300',
    darkClass: 'dark:bg-slate-800/80 dark:text-blue-100 dark:border-cyan-500/50',
    ringClass: 'text-blue-600 dark:text-cyan-400',
    description: 'Verified affiliation linked to an approved organization (not an official spokesperson).',
  },
};

export const ALL_BADGE_KEYS: BadgeCategoryKey[] = [
  'individual',
  'company',
  'brand',
  'government',
  'ngo',
  'financial',
  'political',
  'education',
  'healthcare',
  'news',
  'research',
  'entertainment',
  'technology',
  'environment',
  'innovation',
  'advertiser',
];

/**
 * Resolves the authoritative badge for an account or poll creator.
 * Strictly returns null if verification is NOT completed (anti-spoofing).
 */
export function resolveAuthorizedBadge(input: {
  role: 'individual' | 'company' | 'brand' | 'advertiser' | 'admin';
  orgSubType?: string;
  orgCategoryGroup?: string;
  verificationStatus?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  personnelStatus?: 'active' | 'invited' | 'suspended' | 'revoked';
  affiliatedOrgName?: string;
  affiliatedOrgCategory?: BadgeCategoryKey;
}): {
  badge: BadgeSpec;
  customLabel: string;
  level: VerificationLevel;
} | null {
  // Active linked personnel affiliation takes a clear affiliation badge
  if (input.personnelStatus === 'active' && input.affiliatedOrgName) {
    const cat = input.affiliatedOrgCategory || 'company';
    const labelMap: Partial<Record<BadgeCategoryKey, string>> = {
      government: 'Verified Government Personnel',
      ngo: 'Verified NGO Representative',
      company: 'Verified Company Representative',
      brand: 'Verified Brand Representative',
      education: 'Verified University Personnel',
      research: 'Verified Research Institute Personnel',
      news: 'Verified News Personnel',
      healthcare: 'Verified Healthcare Personnel',
      financial: 'Verified Financial Representative',
    };
    const baseSpec = BADGE_SPECS[cat] ?? BADGE_SPECS.personnel;
    return {
      badge: { ...BADGE_SPECS.personnel, hex: baseSpec.hex },
      customLabel: `${labelMap[cat] || 'Verified Organization Personnel'} · ${input.affiliatedOrgName}`,
      level: 'verified_personnel',
    };
  }

  const isVerified = input.verificationStatus === 'verified' || input.verificationStatus === 'approved';
  if (!isVerified) {
    return null;
  }

  if (input.role === 'individual') {
    return {
      badge: BADGE_SPECS.individual,
      customLabel: BADGE_SPECS.individual.label,
      level: 'individual_verified',
    };
  }

  // Organizational accounts map strictly by verified subtype / group
  const sub = (input.orgSubType || '').toLowerCase();
  const grp = (input.orgCategoryGroup || '').toLowerCase();

  if (sub === 'space_tech_company' || sub === 'robotics_company' || sub === 'space_observatory') {
    return { badge: BADGE_SPECS.innovation, customLabel: BADGE_SPECS.innovation.label, level: 'organization_verified' };
  }
  if (sub === 'ai_company' || sub === 'technology_company') {
    return { badge: BADGE_SPECS.technology, customLabel: BADGE_SPECS.technology.label, level: 'organization_verified' };
  }
  if (sub === 'environmental_org' || sub === 'climate_research_org') {
    return { badge: BADGE_SPECS.environment, customLabel: BADGE_SPECS.environment.label, level: 'organization_verified' };
  }
  if (sub === 'bank' || sub === 'financial_institution' || sub === 'finance_company') {
    return { badge: BADGE_SPECS.financial, customLabel: BADGE_SPECS.financial.label, level: 'organization_verified' };
  }
  if (sub === 'entertainment_company' || sub === 'film_music_studio') {
    return { badge: BADGE_SPECS.entertainment, customLabel: BADGE_SPECS.entertainment.label, level: 'organization_verified' };
  }
  if (sub.includes('research') || sub === 'biotech_institute' || sub === 'open_science_consortium') {
    return { badge: BADGE_SPECS.research, customLabel: BADGE_SPECS.research.label, level: 'organization_verified' };
  }
  if (grp === 'c_government' || sub.includes('government') || sub === 'municipal_corporation' || sub === 'public_authority' || sub === 'national_institution' || sub === 'international_union') {
    return { badge: BADGE_SPECS.government, customLabel: BADGE_SPECS.government.label, level: 'official_government' };
  }
  if (grp === 'd_nonprofit' || sub === 'ngo' || sub === 'charitable_org' || sub === 'foundation' || sub === 'society') {
    return { badge: BADGE_SPECS.ngo, customLabel: BADGE_SPECS.ngo.label, level: 'organization_verified' };
  }
  if (grp === 'e_political' || sub.includes('political') || sub === 'policy_think_tank' || sub === 'advocacy_group') {
    return { badge: BADGE_SPECS.political, customLabel: BADGE_SPECS.political.label, level: 'organization_verified' };
  }
  if (grp === 'f_education_research' || sub === 'school' || sub === 'college' || sub === 'university' || sub === 'educational_institution') {
    return { badge: BADGE_SPECS.education, customLabel: BADGE_SPECS.education.label, level: 'organization_verified' };
  }
  if (grp === 'g_healthcare_medical' || sub === 'hospital' || sub === 'clinic' || sub === 'public_health_org' || sub === 'pharmaceutical_company') {
    return { badge: BADGE_SPECS.healthcare, customLabel: BADGE_SPECS.healthcare.label, level: 'organization_verified' };
  }
  if (grp === 'h_news_media' || sub === 'news_organization' || sub === 'media_publisher' || sub === 'broadcast_tv_radio' || sub === 'independent_journalism') {
    return { badge: BADGE_SPECS.news, customLabel: BADGE_SPECS.news.label, level: 'organization_verified' };
  }
  if (input.role === 'advertiser' || sub === 'advertiser') {
    return { badge: BADGE_SPECS.advertiser, customLabel: BADGE_SPECS.advertiser.label, level: 'verified_advertiser' };
  }
  if (input.role === 'brand' || sub === 'brand') {
    return { badge: BADGE_SPECS.brand, customLabel: BADGE_SPECS.brand.label, level: 'organization_verified' };
  }
  return { badge: BADGE_SPECS.company, customLabel: BADGE_SPECS.company.label, level: 'organization_verified' };
}

/**
 * Common free/consumer email providers that do NOT automatically qualify as institutional domains.
 */
export const FREE_EMAIL_DOMAINS = new Set<string>([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'yahoo.co.uk',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
  'yandex.com',
  'zoho.com',
  'gmx.com',
  'rediffmail.com',
]);

export function checkOfficialEmailDomain(
  email: string,
  websiteUrl?: string
): {
  isValidFormat: boolean;
  domain: string;
  isFreeProvider: boolean;
  matchesWebsiteDomain: boolean;
  requiresExceptionReview: boolean;
  reason?: string;
} {
  const clean = email.trim().toLowerCase();
  const parts = clean.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1] || !parts[1].includes('.')) {
    return {
      isValidFormat: false,
      domain: '',
      isFreeProvider: false,
      matchesWebsiteDomain: false,
      requiresExceptionReview: false,
      reason: 'Enter a valid email address.',
    };
  }
  const domain = parts[1];
  const isFreeProvider = FREE_EMAIL_DOMAINS.has(domain);

  let matchesWebsiteDomain = false;
  if (websiteUrl && websiteUrl.trim()) {
    try {
      const host = new URL(websiteUrl.trim()).hostname.toLowerCase().replace(/^www\./, '');
      matchesWebsiteDomain = domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`);
    } catch {
      matchesWebsiteDomain = false;
    }
  }

  return {
    isValidFormat: true,
    domain,
    isFreeProvider,
    matchesWebsiteDomain,
    requiresExceptionReview: isFreeProvider,
    reason: isFreeProvider
      ? `"${domain}" is a consumer email provider. Official organizational accounts normally require a dedicated institutional domain, or an administrator-reviewed exception.`
      : undefined,
  };
}

/**
 * Password strength policy evaluator for registration & password recovery.
 */
export function evaluatePasswordStrength(password: string): {
  score: number; // 0..4
  label: 'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong';
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (password.length < 10) errors.push('Use at least 10 characters.');
  if (!/[A-Z]/.test(password)) errors.push('Include an uppercase letter.');
  if (!/[a-z]/.test(password)) errors.push('Include a lowercase letter.');
  if (!/[0-9]/.test(password)) errors.push('Include a number.');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('Include a special symbol (e.g. !@#$).');

  const checksPassed = 5 - errors.length;
  const score = Math.min(4, Math.max(0, checksPassed - (password.length < 8 ? 1 : 0)));
  const labels: Array<'Too weak' | 'Weak' | 'Fair' | 'Strong' | 'Very strong'> = [
    'Too weak',
    'Weak',
    'Fair',
    'Strong',
    'Very strong',
  ];

  return {
    score,
    label: labels[score],
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Minimum age eligibility check based on YYYY-MM-DD date of birth.
 */
export function validateMinimumAge(dobIso: string, minAge = 13): {
  valid: boolean;
  age: number;
  reason?: string;
} {
  if (!dobIso || !/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) {
    return { valid: false, age: 0, reason: 'Enter a valid date of birth (YYYY-MM-DD).' };
  }
  const dob = new Date(`${dobIso}T00:00:00Z`);
  if (Number.isNaN(dob.getTime())) {
    return { valid: false, age: 0, reason: 'Invalid date of birth.' };
  }
  const now = new Date();
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const mDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }
  if (age < minAge) {
    return {
      valid: false,
      age,
      reason: `You must be at least ${minAge} years old to create a WEOPINION account.`,
    };
  }
  if (age > 120) {
    return { valid: false, age, reason: 'Please enter a valid date of birth.' };
  }
  return { valid: true, age };
}

/**
 * Risk-based AI moderation decision router.
 * High-impact/uncertain cases NEVER rely solely on AI — routed to human review.
 */
export type ModerationDecision = 'auto_approve' | 'hold_human_review' | 'block_with_appeal';

export function routeModerationRisk(input: {
  riskScore: number; // 0..100
  uncertain?: boolean;
  prohibitedCategories?: string[];
  reviewThreshold?: number;
  blockThreshold?: number;
}): {
  decision: ModerationDecision;
  label: string;
  requiresHumanReview: boolean;
  appealable: boolean;
} {
  const reviewAt = input.reviewThreshold ?? 40;
  const blockAt = input.blockThreshold ?? 80;
  const score = Math.max(0, Math.min(100, Math.round(input.riskScore)));
  const severe = (input.prohibitedCategories || []).some((c) =>
    ['csam', 'terrorism', 'graphic_violence', 'malware', 'scam', 'fraud', 'hate_speech'].includes(
      c.toLowerCase().replace(/[\s-]+/g, '_')
    )
  );

  if (severe || score >= blockAt) {
    return {
      decision: 'block_with_appeal',
      label: 'Blocked — High Risk (Appeal Available)',
      requiresHumanReview: true,
      appealable: true,
    };
  }
  if (input.uncertain || score >= reviewAt) {
    return {
      decision: 'hold_human_review',
      label: 'Held for Human Moderation Review',
      requiresHumanReview: true,
      appealable: true,
    };
  }
  return {
    decision: 'auto_approve',
    label: 'Approved — Low Risk',
    requiresHumanReview: false,
    appealable: false,
  };
}

/**
 * Binary magic-byte inspection to validate real image file formats (JPG, PNG, WebP).
 * Rejects spoofed MIME types, SVG scripts, executables, and oversized files.
 */
export function validateImageMagicBytes(
  bytes: Uint8Array,
  maxBytes = 5 * 1024 * 1024
): {
  valid: boolean;
  detectedMime?: 'image/jpeg' | 'image/png' | 'image/webp';
  reason?: string;
} {
  if (!bytes || bytes.length < 12) {
    return { valid: false, reason: 'File is empty or too small to be a valid image.' };
  }
  if (bytes.length > maxBytes) {
    return {
      valid: false,
      reason: `Image exceeds the maximum allowed size of ${(maxBytes / (1024 * 1024)).toFixed(1)} MB.`,
    };
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { valid: true, detectedMime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { valid: true, detectedMime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, detectedMime: 'image/webp' };
  }
  return {
    valid: false,
    reason: 'Unsupported or invalid image format. Only real JPG, JPEG, PNG, and WebP files are allowed.',
  };
}

/**
 * Pure OTP challenge verification & abuse-control rules.
 */
export interface OtpPolicyState {
  codeHash: string;
  expiresAtMs: number;
  resendAvailableAtMs: number;
  attemptsUsed: number;
  maxAttempts: number;
  verified: boolean;
}

export function evaluateOtpAttempt(params: {
  state: OtpPolicyState;
  candidateHash: string;
  nowMs: number;
}): {
  ok: boolean;
  locked: boolean;
  expired: boolean;
  attemptsRemaining: number;
  reason?: string;
} {
  if (params.state.verified) {
    return { ok: false, locked: true, expired: false, attemptsRemaining: 0, reason: 'This verification code has already been used.' };
  }
  if (params.state.attemptsUsed >= params.state.maxAttempts) {
    return { ok: false, locked: true, expired: false, attemptsRemaining: 0, reason: 'Maximum verification attempts reached. Request a new code.' };
  }
  if (params.nowMs > params.state.expiresAtMs) {
    return { ok: false, locked: false, expired: true, attemptsRemaining: Math.max(0, params.state.maxAttempts - params.state.attemptsUsed), reason: 'Verification code has expired. Request a new code.' };
  }
  if (params.state.codeHash === params.candidateHash) {
    return { ok: true, locked: false, expired: false, attemptsRemaining: params.state.maxAttempts - params.state.attemptsUsed };
  }
  const remaining = Math.max(0, params.state.maxAttempts - (params.state.attemptsUsed + 1));
  return {
    ok: false,
    locked: remaining === 0,
    expired: false,
    attemptsRemaining: remaining,
    reason: remaining === 0 ? 'Incorrect code. Maximum attempts exceeded — request a new OTP.' : `Incorrect code. ${remaining} attempt(s) remaining.`,
  };
}

/**
 * Checks whether verified primary account fields are locked from ordinary self-edits.
 */
export function getLockedProfileFields(user: {
  emailVerified?: boolean;
  phoneVerified?: boolean;
  verificationStatus?: string;
}): { country: boolean; email: boolean; phone: boolean } {
  const isIndividualVerified = user.verificationStatus === 'verified' || (Boolean(user.emailVerified) && Boolean(user.phoneVerified));
  return {
    email: Boolean(user.emailVerified),
    phone: Boolean(user.phoneVerified),
    country: isIndividualVerified,
  };
}
