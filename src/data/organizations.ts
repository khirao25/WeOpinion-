export type OrgCategoryGroup =
  | 'A_individual'
  | 'B_commercial'
  | 'C_government'
  | 'D_nonprofit'
  | 'E_political'
  | 'F_education_research'
  | 'G_healthcare_medical'
  | 'H_news_media'
  | 'I_science_environment';

export type OrgSubType =
  // A
  | 'individual_citizen'
  // B: Commercial & Business
  | 'company'
  | 'brand'
  | 'bank'
  | 'financial_institution'
  | 'finance_company'
  | 'advertiser'
  | 'entertainment_company'
  | 'technology_company'
  | 'ai_company'
  | 'robotics_company'
  | 'space_tech_company'
  | 'digital_asset_business'
  // C: Government & Public Institutions
  | 'government_agency'
  | 'government_department'
  | 'public_authority'
  | 'municipal_corporation'
  | 'public_sector_org'
  | 'national_institution'
  | 'international_union'
  // D: Non-Profit & Social
  | 'ngo'
  | 'social_welfare_org'
  | 'charitable_org'
  | 'environmental_org'
  | 'society'
  | 'foundation'
  | 'community_org'
  | 'public_interest_org'
  // E: Political
  | 'political_party'
  | 'political_research_org'
  | 'political_campaign_org'
  | 'policy_think_tank'
  | 'advocacy_group'
  // F: Education & Research
  | 'school'
  | 'college'
  | 'university'
  | 'educational_institution'
  | 'research_institute'
  | 'science_research_center'
  | 'biological_research_org'
  | 'medical_research_org'
  // G: Healthcare & Medical
  | 'hospital'
  | 'clinic'
  | 'public_health_org'
  | 'pharmaceutical_company'
  | 'health_wellness_org'
  // H: News & Media
  | 'news_organization'
  | 'media_publisher'
  | 'broadcast_tv_radio'
  | 'film_music_studio'
  | 'independent_journalism'
  // I: Science, Environment & Technology
  | 'climate_research_org'
  | 'space_observatory'
  | 'biotech_institute'
  | 'open_science_consortium';

export type OrgVerificationStatus =
  | 'draft'
  | 'submitted'
  | 'otp_pending'
  | 'ai_review'
  | 'manual_review'
  | 'under_review'
  | 'additional_info_required'
  | 'approved'
  | 'rejected'
  | 'suspended';

export interface OrgCategoryGroupSpec {
  group: OrgCategoryGroup;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I';
  label: string;
  description: string;
  defaultRole: 'individual' | 'company' | 'brand' | 'advertiser';
  requiresAdminApproval: boolean;
  commercialAllowed: boolean;
  complianceNotice: string;
  requiredDocs: string[];
  dashboardFeatures: string[];
  subtypes: Array<{ id: OrgSubType; label: string; restrictedNote?: string }>;
}

export const ORG_CATEGORY_GROUPS: OrgCategoryGroupSpec[] = [
  {
    group: 'A_individual',
    code: 'A',
    label: 'Individual Account',
    description: 'Everyday citizens participating in polls, publishing non-commercial local/national polls, commenting, sharing, and following accounts.',
    defaultRole: 'individual',
    requiresAdminApproval: false,
    commercialAllowed: false,
    complianceNotice: 'Non-commercial polls only within your registered country, state, or city.',
    requiredDocs: ['Verified email address'],
    dashboardFeatures: ['Personal feed', 'Saved polls', 'Local/country poll creator', 'Basic summary stats'],
    subtypes: [{ id: 'individual_citizen', label: 'Individual / Citizen' }],
  },
  {
    group: 'B_commercial',
    code: 'B',
    label: 'Commercial & Business',
    description: 'Companies, brands, banks, finance firms, advertisers, AI, robotics, space tech, entertainment, and compliant digital asset businesses.',
    defaultRole: 'company',
    requiresAdminApproval: true,
    commercialAllowed: true,
    complianceNotice: 'Subject to KYB verification, paid multi-region/worldwide distribution, and regional financial/crypto advertising restrictions.',
    requiredDocs: ['Certificate of incorporation / business registration', 'Official corporate domain email', 'Authorized signatory declaration'],
    dashboardFeatures: ['Multi-region geo-fencing', 'Sponsored links & CTAs', 'Demographic PDF reports', 'Team role management', 'Billing & invoices'],
    subtypes: [
      { id: 'company', label: 'Company / Enterprise' },
      { id: 'brand', label: 'Brand / Consumer Goods' },
      { id: 'bank', label: 'Banking Institution', restrictedNote: 'Requires banking license / regulatory registration number.' },
      { id: 'financial_institution', label: 'Financial Institution', restrictedNote: 'Financial disclosure notice enforced on polls.' },
      { id: 'finance_company', label: 'Finance / FinTech Company' },
      { id: 'advertiser', label: 'Advertiser / Media Agency' },
      { id: 'entertainment_company', label: 'Entertainment Company' },
      { id: 'technology_company', label: 'Technology Company' },
      { id: 'ai_company', label: 'Artificial Intelligence Company' },
      { id: 'robotics_company', label: 'Robotics & Automation Company' },
      { id: 'space_tech_company', label: 'Space Technology Company' },
      { id: 'digital_asset_business', label: 'Bitcoin & Digital Asset Business', restrictedNote: 'Restricted by local digital-asset advertising regulations.' },
    ],
  },
  {
    group: 'C_government',
    code: 'C',
    label: 'Government & Public Institutions',
    description: 'Agencies, departments, municipal corporations, public authorities, national institutions, and intergovernmental unions.',
    defaultRole: 'company',
    requiresAdminApproval: true,
    commercialAllowed: false,
    complianceNotice: 'Official government domain (.gov, .nic.in, .eu, .un.org, etc.) and human Verification Admin review strictly required before verified badge issuance.',
    requiredDocs: ['Official public-sector mandate letter', 'Government domain email proof', 'Designated public communications officer ID'],
    dashboardFeatures: ['Civic consultation polls', 'Citizen feedback PDFs', 'Regional ward/city targeting', 'Multilingual reach'],
    subtypes: [
      { id: 'government_agency', label: 'Government Agency' },
      { id: 'government_department', label: 'Government Department' },
      { id: 'public_authority', label: 'Public Authority' },
      { id: 'municipal_corporation', label: 'Municipal Corporation' },
      { id: 'public_sector_org', label: 'Public-Sector Organization' },
      { id: 'national_institution', label: 'Country / National Institution' },
      { id: 'international_union', label: 'International Union / IGO' },
    ],
  },
  {
    group: 'D_nonprofit',
    code: 'D',
    label: 'Non-Profit & Social Organizations',
    description: 'NGOs, charities, social welfare, environmental groups, societies, foundations, and community organizations.',
    defaultRole: 'brand',
    requiresAdminApproval: true,
    commercialAllowed: false,
    complianceNotice: 'Non-profit registration certificate required. Donation/fundraising links undergo link safety checks.',
    requiredDocs: ['NGO / charity registration certificate', 'Official website & mission statement', 'Authorized representative contact'],
    dashboardFeatures: ['Impact sentiment surveys', 'Community polls', 'Grant & stakeholder PDF reports', 'Multilingual outreach'],
    subtypes: [
      { id: 'ngo', label: 'NGO' },
      { id: 'social_welfare_org', label: 'Social Welfare Organization' },
      { id: 'charitable_org', label: 'Charitable Organization' },
      { id: 'environmental_org', label: 'Environmental Organization' },
      { id: 'society', label: 'Registered Society' },
      { id: 'foundation', label: 'Foundation' },
      { id: 'community_org', label: 'Community Organization' },
      { id: 'public_interest_org', label: 'Public-Interest Organization' },
    ],
  },
  {
    group: 'E_political',
    code: 'E',
    label: 'Political Organizations',
    description: 'Political parties, political research organizations, campaign committees, policy think tanks, and advocacy groups.',
    defaultRole: 'company',
    requiresAdminApproval: true,
    commercialAllowed: false,
    complianceNotice: 'MANDATORY DISCLOSURE: All political polls display "Paid / Sponsored by [Entity]" labels and comply with regional election quiet-period laws. Independent legal review required in production.',
    requiredDocs: ['Official election commission or legal registration ID', 'Sponsorship & funding disclosure statement', 'Jurisdiction compliance attestation'],
    dashboardFeatures: ['Disclosure-tagged policy polls', 'Strict regional geo-fencing', 'Aggregate sentiment tracking', 'Audit-logged archives'],
    subtypes: [
      { id: 'political_party', label: 'Political Party', restrictedNote: 'Subject to national election rules & silence periods.' },
      { id: 'political_research_org', label: 'Political Research Organization' },
      { id: 'political_campaign_org', label: 'Political Campaign Organization', restrictedNote: 'Mandatory funding disclosure badge.' },
      { id: 'policy_think_tank', label: 'Policy Think Tank' },
      { id: 'advocacy_group', label: 'Civic Advocacy Group' },
    ],
  },
  {
    group: 'F_education_research',
    code: 'F',
    label: 'Education & Research Institutions',
    description: 'Schools, colleges, universities, educational bodies, research institutes, biological & medical research centers.',
    defaultRole: 'brand',
    requiresAdminApproval: true,
    commercialAllowed: false,
    complianceNotice: 'Academic domain (.edu, .ac.*) verification required. Research polls involving human subjects must note ethics board / IRB status where applicable.',
    requiredDocs: ['Institutional accreditation or .edu/.ac verification', 'Faculty/department sponsor contact', 'Research ethics disclosure (if applicable)'],
    dashboardFeatures: ['Academic survey cohorts', 'Privacy-suppressed cross-tabs', 'Exportable research PDFs', 'Multilingual questionnaires'],
    subtypes: [
      { id: 'school', label: 'School / K-12 Institution' },
      { id: 'college', label: 'College' },
      { id: 'university', label: 'University' },
      { id: 'educational_institution', label: 'Educational Institution' },
      { id: 'research_institute', label: 'Research Institute' },
      { id: 'science_research_center', label: 'Science Research Center' },
      { id: 'biological_research_org', label: 'Biological Research Organization' },
      { id: 'medical_research_org', label: 'Medical Research Organization', restrictedNote: 'Must include non-clinical / IRB disclaimer where applicable.' },
    ],
  },
  {
    group: 'G_healthcare_medical',
    code: 'G',
    label: 'Healthcare & Medical Organizations',
    description: 'Hospitals, clinics, public health bodies, pharmaceutical companies, and health & wellness organizations.',
    defaultRole: 'company',
    requiresAdminApproval: true,
    commercialAllowed: true,
    complianceNotice: 'IMPORTANT: WEOPINION polls capture public opinion only — never clinical trials, patient diagnoses, or protected health records (PHI). Non-clinical disclaimers apply automatically.',
    requiredDocs: ['Healthcare license / ministry registration', 'Compliance officer contact', 'Non-PHI public survey attestation'],
    dashboardFeatures: ['Public-health sentiment polls', 'Non-clinical disclaimer banners', 'Regional wellness breakdowns', 'Safety moderation priority'],
    subtypes: [
      { id: 'hospital', label: 'Hospital / Health System' },
      { id: 'clinic', label: 'Clinic / Diagnostics Center' },
      { id: 'public_health_org', label: 'Public Health Organization' },
      { id: 'pharmaceutical_company', label: 'Pharmaceutical Company', restrictedNote: 'Prescription drug ad rules apply by region.' },
      { id: 'health_wellness_org', label: 'Health & Wellness Organization' },
    ],
  },
  {
    group: 'H_news_media',
    code: 'H',
    label: 'News, Journalism & Media',
    description: 'News organizations, publishers, TV/radio broadcasters, film & music studios, and independent journalism collectives.',
    defaultRole: 'brand',
    requiresAdminApproval: true,
    commercialAllowed: true,
    complianceNotice: 'Press credentials or editorial masthead verification required. Distinguish newsroom polls from sponsored advertorials clearly.',
    requiredDocs: ['Editorial masthead / publisher registration', 'Official media domain email', 'Editorial standards declaration'],
    dashboardFeatures: ['Breaking-topic pulse polls', 'Embeddable social share cards', 'Live audience breakdowns', 'Newsroom PDF briefs'],
    subtypes: [
      { id: 'news_organization', label: 'News Organization' },
      { id: 'media_publisher', label: 'Digital Media Publisher' },
      { id: 'broadcast_tv_radio', label: 'Broadcast TV / Radio Network' },
      { id: 'film_music_studio', label: 'Film / Music Studio' },
      { id: 'independent_journalism', label: 'Independent Journalism Collective' },
    ],
  },
  {
    group: 'I_science_environment',
    code: 'I',
    label: 'Science, Environment & Frontier Tech',
    description: 'Climate institutes, space observatories, biotech labs, and open-science consortia advancing public knowledge.',
    defaultRole: 'brand',
    requiresAdminApproval: true,
    commercialAllowed: false,
    complianceNotice: 'Institutional affiliation and scientific mission documentation reviewed manually by Verification Admin.',
    requiredDocs: ['Institute charter or grant record', 'Official domain email', 'Lead scientist / director contact'],
    dashboardFeatures: ['Global climate & science pulses', 'Cross-country opinion comparisons', 'Research PDF summaries', 'Open-data citation notes'],
    subtypes: [
      { id: 'climate_research_org', label: 'Climate & Sustainability Org' },
      { id: 'space_observatory', label: 'Space Observatory / Aerospace Lab' },
      { id: 'biotech_institute', label: 'Biotechnology Institute' },
      { id: 'open_science_consortium', label: 'Open-Science Consortium' },
    ],
  },
];

export function getOrgGroupSpec(group: OrgCategoryGroup): OrgCategoryGroupSpec {
  return ORG_CATEGORY_GROUPS.find((g) => g.group === group) ?? ORG_CATEGORY_GROUPS[1];
}

export function getOrgSubTypeLabel(subType?: OrgSubType): string {
  if (!subType) return 'Individual';
  for (const grp of ORG_CATEGORY_GROUPS) {
    const match = grp.subtypes.find((s) => s.id === subType);
    if (match) return match.label;
  }
  return subType.replace(/_/g, ' ');
}

export const ORG_VERIFICATION_STATUS_META: Record<
  OrgVerificationStatus,
  { label: string; tone: string }
> = {
  draft: { label: 'Draft', tone: 'text-slate-600 dark:text-slate-400' },
  submitted: { label: 'Submitted', tone: 'text-blue-600 dark:text-cyan-400' },
  otp_pending: { label: 'OTP Pending', tone: 'text-indigo-600 dark:text-indigo-300' },
  ai_review: { label: 'AI Review', tone: 'text-violet-600 dark:text-violet-300' },
  manual_review: { label: 'Manual Review', tone: 'text-amber-600 dark:text-amber-400' },
  under_review: { label: 'Under Review', tone: 'text-amber-600 dark:text-amber-400' },
  additional_info_required: { label: 'Info Required', tone: 'text-orange-600 dark:text-orange-400' },
  approved: { label: 'Approved & Verified', tone: 'text-emerald-600 dark:text-emerald-400' },
  rejected: { label: 'Rejected', tone: 'text-rose-600 dark:text-rose-400' },
  suspended: { label: 'Suspended', tone: 'text-rose-700 dark:text-rose-300' },
};
