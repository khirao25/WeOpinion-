import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  ORG_CATEGORY_GROUPS,
  ORG_VERIFICATION_STATUS_META,
  getOrgGroupSpec,
  type OrgCategoryGroup,
  type OrgSubType,
} from '../data/organizations';
import { EXTENDED_COUNTRIES } from '../data/countries';
import { getStatesForCountry, getCitiesForState } from '../data/geography';
import { checkOfficialEmailDomain } from '../utils/authBadges';
import { VerificationBadge } from './VerificationBadge';
import type { OrganizationAiAssessment, OrganizationApplication, UserProfile } from '../types';

interface OrgOnboardingViewProps {
  user: UserProfile | null;
  applications: OrganizationApplication[];
  onSubmitApplication: (app: OrganizationApplication) => void;
  onRequireAuth: () => void;
}

export const OrgOnboardingView: React.FC<OrgOnboardingViewProps> = ({
  user,
  applications,
  onSubmitApplication,
  onRequireAuth,
}) => {
  const orgGroups = useMemo(
    () => ORG_CATEGORY_GROUPS.filter((g) => g.group !== 'A_individual'),
    []
  );

  const [categoryGroup, setCategoryGroup] = useState<OrgCategoryGroup>('B_commercial');
  const groupSpec = useMemo(() => getOrgGroupSpec(categoryGroup), [categoryGroup]);
  const [subType, setSubType] = useState<OrgSubType>(groupSpec.subtypes[0].id);

  const [orgName, setOrgName] = useState('');
  const [countryCode, setCountryCode] = useState(user?.countryCode || 'IN');
  const states = useMemo(() => getStatesForCountry(countryCode), [countryCode]);
  const [stateProvince, setStateProvince] = useState(user?.stateProvince || states[0]?.name || '');
  const cities = useMemo(
    () => (stateProvince ? getCitiesForState(countryCode, stateProvince) : []),
    [countryCode, stateProvince]
  );
  const [city, setCity] = useState(user?.city || cities[0]?.name || '');
  const [officialEmail, setOfficialEmail] = useState(user?.email || '');
  const [officialMobile, setOfficialMobile] = useState('');
  const [officialAddress, setOfficialAddress] = useState('');
  const [authorizedRepName, setAuthorizedRepName] = useState(user?.fullName || '');
  const [authorizedRepDesignation, setAuthorizedRepDesignation] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);
  const [summary, setSummary] = useState('');
  const [disclosureStatement, setDisclosureStatement] = useState('');
  const [docInput, setDocInput] = useState('');
  const [freeEmailException, setFreeEmailException] = useState(false);

  // Dual official OTP state
  const [emailChalId, setEmailChalId] = useState<string | null>(null);
  const [smsChalId, setSmsChalId] = useState<string | null>(null);
  const [emailOtpPreview, setEmailOtpPreview] = useState<string | null>(null);
  const [smsOtpPreview, setSmsOtpPreview] = useState<string | null>(null);
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [smsOtpCode, setSmsOtpCode] = useState('');
  const [emailOtpVerified, setEmailOtpVerified] = useState(false);
  const [smsOtpVerified, setSmsOtpVerified] = useState(false);
  const [aiScreening, setAiScreening] = useState<OrganizationAiAssessment | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);

  const domainCheck = useMemo(
    () => checkOfficialEmailDomain(officialEmail, websiteUrl),
    [officialEmail, websiteUrl]
  );

  const handleGroupChange = (nextGroup: OrgCategoryGroup) => {
    setCategoryGroup(nextGroup);
    const nextSpec = getOrgGroupSpec(nextGroup);
    setSubType(nextSpec.subtypes[0].id);
  };

  const handleCountryChange = (code: string) => {
    setCountryCode(code);
    const nextStates = getStatesForCountry(code);
    setStateProvince(nextStates[0]?.name || '');
    setCity('');
  };

  const handleOrgLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFormError('Official logo must be JPG, PNG, or WebP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setFormError('Official logo must be smaller than 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setLogoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSendOrgOtp = async (channel: 'email' | 'sms') => {
    setFormError(null);
    const target = channel === 'email' ? officialEmail.trim() : officialMobile.trim();
    if (!target) {
      setFormError(`Enter official ${channel === 'email' ? 'email address' : 'mobile number'} first.`);
      return;
    }
    try {
      const resp = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, channel, purpose: 'org_verification' }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFormError(data.error || 'Could not send OTP.');
        return;
      }
      if (channel === 'email') {
        setEmailChalId(data.challengeId);
        setEmailOtpPreview(data.previewDeliveryCode || null);
        setEmailOtpVerified(false);
      } else {
        setSmsChalId(data.challengeId);
        setSmsOtpPreview(data.previewDeliveryCode || null);
        setSmsOtpVerified(false);
      }
    } catch {
      setFormError('Could not reach OTP verification service.');
    }
  };

  const handleVerifyOrgOtp = async (channel: 'email' | 'sms') => {
    setFormError(null);
    const challengeId = channel === 'email' ? emailChalId : smsChalId;
    const code = (channel === 'email' ? emailOtpCode : smsOtpCode).trim();
    if (!challengeId || !/^\d{6}$/.test(code)) {
      setFormError(`Enter the 6-digit ${channel} OTP.`);
      return;
    }
    try {
      const resp = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.verified) {
        setFormError(data.error || 'OTP verification failed.');
        return;
      }
      if (channel === 'email') setEmailOtpVerified(true);
      else setSmsOtpVerified(true);
    } catch {
      setFormError('OTP verification request failed.');
    }
  };

  const handleRunAiScreening = async () => {
    setFormError(null);
    if (!orgName.trim() || !officialEmail.trim() || !registrationNumber.trim() || !summary.trim()) {
      setFormError('Fill organization name, email, registration ID, and mission summary before AI review.');
      return;
    }
    setAiBusy(true);
    try {
      const resp = await fetch('/api/ai/verify-organization', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orgName: orgName.trim(),
          categoryGroup,
          subType,
          officialEmail: officialEmail.trim(),
          websiteUrl: websiteUrl.trim(),
          registrationNumber: registrationNumber.trim(),
          documentNames: docInput.split(',').map((s) => s.trim()).filter(Boolean),
          summary: summary.trim(),
          existingOrgNames: applications.map((a) => a.orgName),
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.assessment) {
        setAiScreening(data.assessment);
      } else {
        setFormError(data.error || 'AI screening unavailable; application proceeds directly to manual admin review.');
      }
    } catch {
      setFormError('Could not reach AI screening endpoint.');
    } finally {
      setAiBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittedNotice(null);

    if (!user) {
      onRequireAuth();
      return;
    }
    if (!orgName.trim() || !officialEmail.trim() || !officialMobile.trim() || !registrationNumber.trim() || !summary.trim()) {
      setFormError('Legal name, official email, official mobile, registration ID, and mission summary are required.');
      return;
    }
    if (!authorizedRepName.trim() || !authorizedRepDesignation.trim()) {
      setFormError('Authorized representative name and designation are required.');
      return;
    }
    if (!domainCheck.isValidFormat) {
      setFormError('Enter a valid official organization email address.');
      return;
    }
    if (domainCheck.isFreeProvider && !freeEmailException) {
      setFormError('Consumer email domains do not auto-qualify. Use an official domain or tick the administrator-reviewed exception request.');
      return;
    }
    if (websiteUrl.trim() && !websiteUrl.trim().startsWith('https://')) {
      setFormError('Organization website must begin with https://');
      return;
    }
    if (categoryGroup === 'E_political' && !disclosureStatement.trim()) {
      setFormError('Political organizations must provide a mandatory funding/sponsorship disclosure statement.');
      return;
    }

    const now = new Date().toISOString();
    const docNames = docInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    // OTP verification alone NEVER grants an approved badge!
    const nextStatus = !emailOtpVerified || !smsOtpVerified
      ? 'otp_pending'
      : aiScreening
      ? 'manual_review'
      : 'ai_review';

    const application: OrganizationApplication = {
      id: `org-app-${Date.now()}`,
      applicantUid: user.uid,
      orgName: orgName.trim(),
      categoryGroup,
      subType,
      countryCode,
      stateProvince: stateProvince.trim(),
      city: city.trim(),
      officialAddress: officialAddress.trim() || undefined,
      officialEmail: officialEmail.trim(),
      officialMobile: officialMobile.trim(),
      emailOtpVerified,
      mobileOtpVerified: smsOtpVerified,
      freeEmailExceptionRequested: domainCheck.isFreeProvider && freeEmailException,
      websiteUrl: websiteUrl.trim(),
      registrationNumber: registrationNumber.trim(),
      authorizedRepName: authorizedRepName.trim(),
      authorizedRepDesignation: authorizedRepDesignation.trim(),
      logoDataUrl,
      summary: summary.trim(),
      disclosureStatement: disclosureStatement.trim() || undefined,
      documentNames: docNames.length > 0 ? docNames : groupSpec.requiredDocs.slice(0, 1),
      aiAssessment: aiScreening || undefined,
      status: nextStatus,
      submittedAt: now,
      updatedAt: now,
    };

    onSubmitApplication(application);
    setSubmittedNotice(
      `Application "${application.orgName}" submitted with status "${ORG_VERIFICATION_STATUS_META[nextStatus].label}". Official verification badge is granted strictly after Verification Admin approval.`
    );
    setOrgName('');
    setWebsiteUrl('');
    setRegistrationNumber('');
    setSummary('');
    setDisclosureStatement('');
    setDocInput('');
    setOfficialAddress('');
    setAiScreening(null);
    setLogoDataUrl(undefined);
  };

  const selectedSubTypeMeta = groupSpec.subtypes.find((s) => s.id === subType);
  const myApps = user ? applications.filter((a) => a.applicantUid === user.uid || user.role === 'admin') : [];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-blue-900/50 bg-white dark:bg-[#0B1730] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-cyan-400">
              <Landmark className="h-3.5 w-3.5" />
              Institutional &amp; Organization Verification
            </div>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Register a Specialized Organization Account
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              Dedicated onboarding across Commercial, Government, Non-Profit, Political, Education &amp; Research, Healthcare, News &amp; Media, and Science &amp; Environment groups. All applications undergo manual admin review — never self-verified.
            </p>
          </div>
          <div className="text-right text-xs text-slate-500 dark:text-slate-400">
            <div className="font-semibold text-slate-900 dark:text-white">Groups B – I</div>
            <div>{orgGroups.reduce((n, g) => n + g.subtypes.length, 0)} specialized subtypes</div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Group Selector Sidebar */}
        <aside className="lg:col-span-4 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 mb-2">
            Select Organization Group
          </div>
          {orgGroups.map((g) => {
            const active = g.group === categoryGroup;
            return (
              <button
                key={g.group}
                type="button"
                onClick={() => handleGroupChange(g.group)}
                className={`w-full text-left rounded-xl border px-3.5 py-3 transition ${
                  active
                    ? 'border-blue-600 dark:border-cyan-400 bg-blue-50 dark:bg-blue-950/60'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1730] hover:border-blue-300 dark:hover:border-blue-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">
                    {g.code}. {g.label}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {g.subtypes.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                  {g.description}
                </p>
              </button>
            );
          })}
        </aside>

        {/* Application Form */}
        <section className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/80 dark:bg-amber-950/30 p-4">
            <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold">Compliance &amp; Review Notice — {groupSpec.label}</div>
                <p className="mt-1 leading-relaxed">{groupSpec.complianceNotice}</p>
                {selectedSubTypeMeta?.restrictedNote && (
                  <p className="mt-1 font-medium">Subtype note: {selectedSubTypeMeta.restrictedNote}</p>
                )}
              </div>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-slate-200 dark:border-blue-900/50 bg-white dark:bg-[#0B1730] p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <Building2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
              Application Details
            </div>

            {formError && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
                {formError}
              </div>
            )}
            {submittedNotice && (
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{submittedNotice}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Specialized Organization Type
                </label>
                <select
                  value={subType}
                  onChange={(e) => setSubType(e.target.value as OrgSubType)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {groupSpec.subtypes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Legal Organization Name *
                </label>
                <input
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  placeholder="e.g. Global Climate Policy Institute"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Country / Territory *
                </label>
                <select
                  value={countryCode}
                  onChange={(e) => handleCountryChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                >
                  {EXTENDED_COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  State / Province
                </label>
                {states.length > 0 ? (
                  <select
                    value={stateProvince}
                    onChange={(e) => {
                      setStateProvince(e.target.value);
                      setCity('');
                    }}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Select state…</option>
                    {states.map((st) => (
                      <option key={st.code} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={stateProvince}
                    onChange={(e) => setStateProvince(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  City
                </label>
                {cities.length > 0 ? (
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Select city…</option>
                    {cities.map((ct) => (
                      <option key={ct.name} value={ct.name}>
                        {ct.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Domain Email *
                </label>
                <input
                  type="email"
                  value={officialEmail}
                  onChange={(e) => setOfficialEmail(e.target.value)}
                  placeholder="press@organization.org"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Website (HTTPS)
                </label>
                <input
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://organization.org"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Registration / License / Accreditation ID *
                </label>
                <input
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="CIN / NGO ID / .gov mandate / IRB #"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Verification Document References (comma-separated)
                </label>
                <input
                  value={docInput}
                  onChange={(e) => setDocInput(e.target.value)}
                  placeholder="incorporation.pdf, signatory-letter.pdf"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Organization Mission &amp; Polling Purpose *
              </label>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Describe how your organization intends to use WEOPINION verified polls and research analytics…"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Mobile Number (with country code) *
                </label>
                <input
                  value={officialMobile}
                  onChange={(e) => setOfficialMobile(e.target.value)}
                  placeholder="+91 20 2612 4400"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Street Address
                </label>
                <input
                  value={officialAddress}
                  onChange={(e) => setOfficialAddress(e.target.value)}
                  placeholder="Registered headquarters address"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {officialEmail && domainCheck.isValidFormat && (
              <div className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                domainCheck.isFreeProvider
                  ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                  : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              }`}>
                {domainCheck.isFreeProvider ? (
                  <div className="space-y-2">
                    <p>{domainCheck.reason}</p>
                    <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
                      <input
                        type="checkbox"
                        checked={freeEmailException}
                        onChange={(e) => setFreeEmailException(e.target.checked)}
                      />
                      Request administrator-reviewed exception for non-custom domain
                    </label>
                  </div>
                ) : (
                  <p>
                    Institutional domain detected (<strong>{domainCheck.domain}</strong>)
                    {websiteUrl ? (domainCheck.matchesWebsiteDomain ? ' · Matches website domain.' : ' · Domain differs from website URL; admin will verify.') : '.'}
                  </p>
                )}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Authorized Representative Name *
                </label>
                <input
                  value={authorizedRepName}
                  onChange={(e) => setAuthorizedRepName(e.target.value)}
                  placeholder="Full legal name"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Representative Designation *
                </label>
                <input
                  value={authorizedRepDesignation}
                  onChange={(e) => setAuthorizedRepDesignation(e.target.value)}
                  placeholder="e.g. Director of Communications"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Official Logo + Dual OTP + AI Screening */}
            <div className="grid gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-3 space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                  <span className="inline-flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" /> Official Email OTP</span>
                  {emailOtpVerified && <span className="text-emerald-600 dark:text-emerald-400">Verified</span>}
                </div>
                {!emailOtpVerified && (
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => handleSendOrgOtp('email')} className="px-2.5 py-1.5 rounded-lg border border-blue-600 text-blue-600 dark:text-cyan-400 dark:border-cyan-400 font-semibold cursor-pointer">
                      {emailChalId ? 'Resend' : 'Send OTP'}
                    </button>
                    {emailChalId && (
                      <>
                        <input value={emailOtpCode} onChange={(e) => setEmailOtpCode(e.target.value)} maxLength={6} placeholder="6 digits" className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] font-mono text-slate-900 dark:text-white" />
                        <button type="button" onClick={() => handleVerifyOrgOtp('email')} className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer">Verify</button>
                      </>
                    )}
                  </div>
                )}
                {emailOtpPreview && !emailOtpVerified && <p className="font-mono text-[10px] text-amber-700 dark:text-amber-300">Preview: {emailOtpPreview}</p>}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-3 space-y-2">
                <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-white">
                  <span className="inline-flex items-center gap-1.5"><Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400" /> Official Mobile OTP</span>
                  {smsOtpVerified && <span className="text-emerald-600 dark:text-emerald-400">Verified</span>}
                </div>
                {!smsOtpVerified && (
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => handleSendOrgOtp('sms')} className="px-2.5 py-1.5 rounded-lg border border-blue-600 text-blue-600 dark:text-cyan-400 dark:border-cyan-400 font-semibold cursor-pointer">
                      {smsChalId ? 'Resend' : 'Send OTP'}
                    </button>
                    {smsChalId && (
                      <>
                        <input value={smsOtpCode} onChange={(e) => setSmsOtpCode(e.target.value)} maxLength={6} placeholder="6 digits" className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] font-mono text-slate-900 dark:text-white" />
                        <button type="button" onClick={() => handleVerifyOrgOtp('sms')} className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer">Verify</button>
                      </>
                    )}
                  </div>
                )}
                {smsOtpPreview && !smsOtpVerified && <p className="font-mono text-[10px] text-amber-700 dark:text-amber-300">Preview: {smsOtpPreview}</p>}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer hover:border-blue-500">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{logoDataUrl ? 'Replace Official Logo' : 'Upload Official Logo'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleOrgLogoUpload} className="sr-only" />
                </label>
                {logoDataUrl && <img src={logoDataUrl} alt="Org logo preview" className="w-9 h-9 rounded-lg object-cover border border-slate-300 dark:border-slate-700" />}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-500 dark:text-slate-400">Badge after approval:</span>
                <VerificationBadge
                  role={groupSpec.defaultRole}
                  orgCategoryGroup={categoryGroup}
                  orgSubType={subType}
                  verificationStatus="verified"
                  mode="full"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={aiBusy}
                onClick={handleRunAiScreening}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 dark:border-cyan-800 bg-blue-50 dark:bg-cyan-950/30 text-xs font-semibold text-blue-700 dark:text-cyan-300 hover:bg-blue-100 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiBusy ? 'Running AI Screening…' : 'Run AI Pre-Verification Check'}
              </button>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                OTP alone never grants an official verification badge.
              </span>
            </div>

            {aiScreening && (
              <div className="rounded-xl border border-violet-300 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 text-xs space-y-1">
                <div className="font-semibold text-violet-900 dark:text-violet-200">
                  AI Verification Assessment · Risk Score: {aiScreening.riskScore}/100 · Recommendation: {aiScreening.recommendation.replace(/_/g, ' ')}
                </div>
                <p className="text-violet-800 dark:text-violet-300">{aiScreening.summary}</p>
                {aiScreening.duplicateSuspected && (
                  <p className="font-semibold text-rose-700 dark:text-rose-300">Potential duplicate organization name flagged for human admin review.</p>
                )}
              </div>
            )}

            {(categoryGroup === 'E_political' || categoryGroup === 'G_healthcare_medical' || categoryGroup === 'B_commercial') && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Public Sponsorship / Compliance Disclosure {categoryGroup === 'E_political' ? '*' : '(Recommended)'}
                </label>
                <input
                  value={disclosureStatement}
                  onChange={(e) => setDisclosureStatement(e.target.value)}
                  placeholder={
                    categoryGroup === 'E_political'
                      ? 'e.g. Paid for & sponsored by Citizens Policy Committee'
                      : categoryGroup === 'G_healthcare_medical'
                      ? 'e.g. Public wellness opinions only — non-clinical survey'
                      : 'e.g. Corporate research by Acme Holdings'
                  }
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            )}

            <div className="rounded-xl bg-slate-50 dark:bg-[#060E1F] border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300">
              <div className="font-semibold text-slate-900 dark:text-white mb-1 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                Included Dashboard Tools (after Verification Admin approval)
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {groupSpec.dashboardFeatures.map((feat) => (
                  <span key={feat}>· {feat}</span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Commercial publishing allowed: <strong className="text-slate-900 dark:text-white">{groupSpec.commercialAllowed ? 'Yes (paid plans)' : 'No (non-commercial / civic)'}</strong>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 dark:text-[#060E1F] px-5 py-2.5 text-sm font-semibold text-white transition"
              >
                {user ? 'Submit for Admin Verification' : 'Sign In to Apply'}
              </button>
            </div>
          </form>

          {myApps.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-blue-900/50 bg-white dark:bg-[#0B1730] p-5 space-y-3">
              <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                Submitted Verification Applications
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {myApps.map((app) => {
                  const meta = ORG_VERIFICATION_STATUS_META[app.status];
                  return (
                    <div key={app.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">{app.orgName}</div>
                        <div className="text-slate-500 dark:text-slate-400">
                          {app.subType.replace(/_/g, ' ')} · {app.countryCode} · Reg: {app.registrationNumber}
                        </div>
                        {app.adminNote && (
                          <div className="mt-0.5 text-slate-600 dark:text-slate-300">Note: {app.adminNote}</div>
                        )}
                      </div>
                      <div className={`inline-flex items-center gap-1 font-semibold ${meta.tone}`}>
                        <Clock className="h-3.5 w-3.5" />
                        {meta.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
