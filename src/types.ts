import type {
  OrgCategoryGroup,
  OrgSubType,
  OrgVerificationStatus,
} from './data/organizations';

export type { OrgCategoryGroup, OrgSubType, OrgVerificationStatus };

export type PollDurationDays = 7 | 10 | 14 | 21 | 30;

export type AccountRole =
  | 'individual'
  | 'company'
  | 'brand'
  | 'advertiser'
  | 'admin';

export type AdminRole =
  | 'master_super_admin'
  | 'technical_admin'
  | 'finance_admin'
  | 'support_admin'
  | 'verification_admin'
  | 'content_moderator'
  | 'business_admin'
  | 'advertiser_admin'
  | 'analytics_admin';

export type IndividualPlanId =
  | 'FREE'
  | 'PREMIUM'
  | 'GLOBAL'
  | 'PROFESSIONAL';

export type AgeGroup =
  | '18-24'
  | '25-34'
  | '35-44'
  | '45-54'
  | '55-64'
  | '65+'
  | 'Prefer not to say';

export type GenderOption =
  | 'Woman'
  | 'Man'
  | 'Non-binary'
  | 'Other / self-described'
  | 'Prefer not to say';

export type CtaLabel =
  | 'Visit Website'
  | 'Buy Now'
  | 'Shop Now'
  | 'Learn More'
  | 'Book Now'
  | 'View Product'
  | 'Explore Offer';

export interface GeoTarget {
  countries: string[]; // ISO-2 uppercase codes
  states: string[]; // State/Province names validated against parent countries
  cities: string[]; // City names validated against parent states/countries
  isWorldwide: boolean;
}

export interface CountryInfo {
  code: string; // ISO-2
  name: string;
  flag: string;
  region: 'Asia' | 'Europe' | 'North America' | 'South America' | 'Africa' | 'Oceania' | 'Middle East';
  currency: string;
  taxLabel: string;
  taxRate: number; // e.g., 0.18 for 18% GST
}

export interface IndividualPlanConfig {
  id: IndividualPlanId;
  name: string;
  audience: string;
  monthlyPriceUsd: number;
  annualPriceUsd: number;
  monthlyPollLimit: number;
  maxCountries: number; // -1 = unlimited
  worldwideAllowed: boolean;
  maxDurationDays: number;
  aiAccess: boolean;
  advancedAnalytics: boolean;
  pdfExportLevel: 'basic' | 'advanced' | 'research';
  features: string[];
}

export interface CompanyPricingConfig {
  baseSingleCountryUsd: number;
  companyBaseFeeUsd: number;
  brandBaseFeeUsd: number;
  advertiserBaseFeeUsd: number;
  countryTargetingFeeUsd: number;
  stateTargetingFeeUsd: number;
  cityTargetingFeeUsd: number;
  additionalCountryUsd: number;
  additionalStateUsd: number;
  additionalCityUsd: number;
  worldwideDistributionUsd: number;
  featuredPromotionUsd: number;
  extendedDurationUsd: number;
  advancedAnalyticsUsd: number;
  aiResearchReportUsd: number;
  defaultTaxRate: number;
  allowPromotionalDiscounts: boolean;
  currency: string;
}

export interface EmergencyControls {
  disablePollPublishing: boolean;
  disableVoting: boolean;
  pauseCompanyPublishing: boolean;
  pauseAdvertising: boolean;
  suspendPayments: boolean;
  allowIndividualForeignTargeting: boolean;
  restrictedCountries: string[];
  restrictedStates: string[];
  lastUpdatedAt?: string;
  lastUpdatedBy?: string;
  lastReason?: string;
}

export interface AiPlatformConfig {
  defaultModel: string;
  moderationThreshold: number; // 0-100 risk score for human review flag
  autoSummaryEnabled: boolean;
  allowIndividualAiTools: boolean;
  maxPromptLength: number;
}

export interface PlatformConfig {
  individualPlans: IndividualPlanConfig[];
  companyPricing: CompanyPricingConfig;
  privacyThresholdMinVotes: number;
  crossSegmentPrivacyMultiplier: number; // e.g., 2x stricter when combining city+age+gender
  enabledCountries: string[];
  enabledLanguages?: string[];
  allowedPollDurations?: number[];
  minPollDays?: number;
  maxPollDays?: number;
  socialSharingEnabled?: boolean;
  emergencyControls: EmergencyControls;
  aiConfig: AiPlatformConfig;
}

export interface OrganizationAiAssessment {
  riskScore: number; // 0-100
  domainMatch: boolean;
  freeEmailDetected: boolean;
  duplicateSuspected: boolean;
  documentSignals: string[];
  recommendation: 'manual_review' | 'request_info' | 'high_risk_flag';
  summary: string;
  reviewedAt: string;
}

export interface OrganizationApplication {
  id: string;
  applicantUid: string;
  orgName: string;
  categoryGroup: OrgCategoryGroup;
  subType: OrgSubType;
  countryCode: string;
  stateProvince: string;
  city: string;
  officialAddress?: string;
  officialEmail: string;
  officialMobile?: string;
  emailOtpVerified?: boolean;
  mobileOtpVerified?: boolean;
  freeEmailExceptionRequested?: boolean;
  websiteUrl: string;
  registrationNumber: string;
  authorizedRepName?: string;
  authorizedRepDesignation?: string;
  logoDataUrl?: string;
  summary: string;
  disclosureStatement?: string;
  documentNames: string[];
  aiAssessment?: OrganizationAiAssessment;
  status: OrgVerificationStatus;
  adminNote?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface VerificationChangeRequest {
  id: string;
  userId: string;
  userName: string;
  field: 'countryCode' | 'email' | 'phone';
  currentValue: string;
  requestedValue: string;
  reason: string;
  supportingProofName?: string;
  newContactOtpVerified: boolean;
  status: 'pending_review' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrgPersonnelRecord {
  id: string;
  orgId: string;
  orgName: string;
  orgCategoryGroup: OrgCategoryGroup;
  orgBadgeCategory:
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
    | 'advertiser';
  employeeId: string;
  fullName: string;
  email: string;
  mobile: string;
  designation: string;
  department: string;
  role: 'owner' | 'publisher' | 'analyst' | 'report_viewer' | 'representative';
  permissionLevel: 'admin' | 'editor' | 'viewer';
  affiliationStatus: 'active' | 'invited' | 'suspended' | 'revoked';
  verificationStatus: 'pending_otp' | 'verified' | 'revoked';
  invitedAt: string;
  updatedAt: string;
}

export interface ModerationAppeal {
  id: string;
  moderationItemId: string;
  targetType: 'poll' | 'comment' | 'company' | 'advertiser' | 'image';
  targetTitle: string;
  appellantUid: string;
  appellantName: string;
  rejectionReason: string;
  appealMessage: string;
  status: 'pending_human_review' | 'upheld' | 'restored';
  adminDecisionNote?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface PollTranslation {
  langCode: string;
  title: string;
  question: string;
  description: string;
  options: Array<{ id: string; label: string }>;
  translatedAt: string;
  source: 'ai_assisted' | 'creator_edited';
}

export interface ShareMetadata {
  canonicalUrl: string;
  shareUrl: string;
  ogImageUrl: string;
  whatsapp: string;
  twitter: string;
  facebook: string;
  linkedin: string;
  telegram: string;
  reddit: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  displayName: string;
  username?: string;
  dateOfBirth?: string;
  email: string;
  phone: string;
  countryCode: string;
  stateProvince: string;
  city: string;
  postalCode: string;
  preferredLanguage: string;
  photoURL?: string;
  authProvider?: 'email_password' | 'mobile_otp' | 'google' | 'apple' | 'facebook' | 'preview';
  termsAcceptedAt?: string;
  privacyAcceptedAt?: string;
  role: AccountRole;
  orgCategoryGroup?: OrgCategoryGroup;
  orgSubType?: OrgSubType;
  adminRole?: AdminRole;
  emailVerified: boolean;
  phoneVerified: boolean;
  locationSelfDeclared: boolean;
  locationConfidence?: 'self_declared' | 'verified_email_region' | 'admin_verified';
  // Optional linked organization personnel affiliation (independent from personal account)
  affiliatedOrgId?: string;
  affiliatedOrgName?: string;
  affiliatedOrgCategory?: OrgPersonnelRecord['orgBadgeCategory'];
  personnelStatus?: 'active' | 'invited' | 'suspended' | 'revoked';
  personnelDesignation?: string;
  // Voluntary, consent-gated demographic attributes (never publicly exposed per-user)
  ageGroup?: AgeGroup;
  gender?: GenderOption;
  demographicConsent?: boolean;
  suspended?: boolean;
  planTier: IndividualPlanId;
  subscriptionCadence?: 'monthly' | 'annual';
  pollCredits: number;
  companyName?: string;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  publicIdentityConsent: boolean;
  marketingConsent: boolean;
  followingIds: string[];
  connectionIds: string[];
  savedPollIds: string[];
}

export interface AccountDirectoryEntry {
  uid: string;
  name: string;
  email: string;
  role: AccountRole;
  adminRole?: AdminRole;
  countryCode: string;
  stateProvince: string;
  city: string;
  planTier: IndividualPlanId;
  verificationStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  suspended: boolean;
  pollsPublished: number;
  createdAt: string;
}

export interface PollOption {
  id: string;
  label: string;
  votes: number;
}

export interface CommercialLink {
  url: string;
  label: CtaLabel;
  domain: string;
  secondaryUrl?: string;
  secondaryLabel?: CtaLabel;
  secondaryDomain?: string;
  clicks: number;
}

export interface CountryVoteStat {
  countryCode: string;
  votes: number;
}

export interface GeoStateVoteStat {
  countryCode: string;
  stateName: string;
  votes: number;
}

export interface GeoCityVoteStat {
  countryCode: string;
  stateName: string;
  cityName: string;
  votes: number;
}

export interface DemographicCountRow {
  label: string;
  votes: number;
  leadingOption?: string;
}

export interface CombinedGeoDemoRow {
  countryCode: string;
  stateName: string;
  cityName: string;
  ageGroup: AgeGroup | 'Undisclosed';
  gender: GenderOption | 'Undisclosed';
  votes: number;
  leadingOption: string;
}

export interface PollComment {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: AccountRole;
  authorVerified: boolean;
  text: string;
  createdAt: string;
  likes: number;
}

export interface VoteHistoryEntry {
  id: string;
  voterId: string;
  previousOptionId: string | null;
  newOptionId: string;
  countryCode: string;
  timestamp: string;
}

export interface Poll {
  id: string;
  title: string;
  question: string;
  description: string;
  category: string;
  subcategory?: string;
  hashtags: string[];
  creatorId: string;
  creatorName: string;
  creatorRole: AccountRole;
  creatorOrgCategoryGroup?: OrgCategoryGroup;
  creatorOrgSubType?: OrgSubType;
  creatorVerified: boolean;
  creatorCountry: string;
  creatorState?: string;
  creatorCity?: string;
  imageUrl?: string;
  imageAlt?: string;
  options: PollOption[];
  totalVotes: number;
  views: number;
  likes: number;
  shares: number;
  shareClicks?: number;
  commentsEnabled: boolean;
  anonymousVoting: boolean;
  allowVoteChange: boolean;
  status:
    | 'draft'
    | 'pending_payment'
    | 'pending_moderation'
    | 'pending_review'
    | 'scheduled'
    | 'active'
    | 'published'
    | 'closed'
    | 'deactivated'
    | 'rejected'
    | 'suspended';
  durationDays?: number;
  createdAt: string;
  closesAt: string;
  closedAt?: string;
  originalLanguage?: string;
  translations?: Record<string, PollTranslation>;
  topicOfTheDay?: boolean;
  weeklyHighlight?: boolean;
  publicResultsEnabled?: boolean;
  disclosureLabel?: string;
  complianceDisclaimer?: string;
  // Distribution settings (strict Country -> State -> City hierarchy)
  distributionCountries: string[]; // ISO-2 codes (kept for backward compatibility)
  distributionStates?: string[];
  distributionCities?: string[];
  isWorldwide: boolean;
  geoTarget?: GeoTarget;
  distributionPlanUsed: string;
  distributionPaidAmount: number;
  // Commercial
  isSponsored: boolean;
  commercialLink?: CommercialLink;
  // Aggregate-only geographic & demographic breakdowns (never individual PII)
  geoStats: CountryVoteStat[];
  stateStats?: GeoStateVoteStat[];
  cityStats?: GeoCityVoteStat[];
  ageStats?: DemographicCountRow[];
  genderStats?: DemographicCountRow[];
  combinedStats?: CombinedGeoDemoRow[];
  demographicDisclosedCount?: number;
  demographicUndisclosedCount?: number;
  trendData: { day: string; votes: number }[];
  comments: PollComment[];
  // Optional AI analysis cached
  aiInsightSummary?: string;
}

export interface InvoiceLineItem {
  label: string;
  amountUsd: number;
}

export interface PriceQuote {
  currency: string;
  lineItems: InvoiceLineItem[];
  subtotalUsd: number;
  discountUsd: number;
  taxLabel: string;
  taxRate: number;
  taxUsd: number;
  totalUsd: number;
}

export interface TransactionRecord {
  id: string;
  idempotencyKey: string;
  userId: string;
  userName: string;
  accountRole: AccountRole;
  type: 'subscription' | 'company_poll' | 'worldwide_upgrade' | 'ad_campaign';
  referenceTitle: string;
  countries: string[];
  states?: string[];
  cities?: string[];
  isWorldwide: boolean;
  subtotalUsd: number;
  taxUsd: number;
  discountUsd: number;
  totalUsd: number;
  currency: string;
  gateway: 'razorpay' | 'stripe' | 'sandbox';
  status: 'verified' | 'sandbox_verified' | 'failed' | 'refunded';
  invoiceNumber: string;
  createdAt: string;
}

export interface AdCampaign {
  id: string;
  advertiserId: string;
  advertiserName: string;
  title: string;
  format: 'sponsored_post' | 'sponsored_poll' | 'homepage_banner' | 'category_banner';
  headline: string;
  bodyCopy: string;
  destinationUrl: string;
  destinationDomain: string;
  ctaLabel: CtaLabel;
  targetCountries: string[];
  targetStates?: string[];
  targetCities?: string[];
  isWorldwide: boolean;
  dailyBudgetUsd: number;
  totalBudgetUsd: number;
  spentUsd: number;
  impressions: number;
  clicks: number;
  status: 'pending_review' | 'active' | 'paused' | 'rejected';
  startDate: string;
  endDate: string;
}

export interface ModerationItem {
  id: string;
  targetType: 'poll' | 'comment' | 'company' | 'advertiser';
  targetId: string;
  title: string;
  reason: string;
  riskScore: number; // 0-100
  status: 'open' | 'approved' | 'removed' | 'escalated';
  reportedBy: string;
  createdAt: string;
  aiNote: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  details: string;
  timestamp: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  permission: 'owner' | 'publisher' | 'analyst' | 'report_viewer';
  status: 'active' | 'invited';
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  type: 'vote' | 'distribution' | 'payment' | 'moderation' | 'system';
  read: boolean;
  createdAt: string;
}

export type PdfReportScope =
  | 'complete'
  | 'executive'
  | 'geographic'
  | 'demographic'
  | 'results'
  | 'ai_insights'
  | 'engagement';
