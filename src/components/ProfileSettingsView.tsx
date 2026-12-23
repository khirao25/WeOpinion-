import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  LogOut,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type {
  AccountRole,
  AgeGroup,
  GenderOption,
  UserProfile,
  VerificationChangeRequest,
} from '../types';
import { EXTENDED_COUNTRIES, getCountryByCode } from '../data/countries';
import { getCitiesForState, getStatesForCountry } from '../data/geography';
import { getLockedProfileFields } from '../utils/authBadges';
import { VerificationBadge } from './VerificationBadge';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileSettingsViewProps {
  user: UserProfile;
  isDark: boolean;
  changeRequests?: VerificationChangeRequest[];
  onToggleTheme: () => void;
  onUpdateUser: (patch: Partial<UserProfile>) => void;
  onSubmitChangeRequest?: (req: VerificationChangeRequest) => void;
  onSignOut: () => void;
  onOpenLegal: () => void;
}

const AGE_GROUPS: AgeGroup[] = [
  '18-24',
  '25-34',
  '35-44',
  '45-54',
  '55-64',
  '65+',
  'Prefer not to say',
];

const GENDER_OPTIONS: GenderOption[] = [
  'Woman',
  'Man',
  'Non-binary',
  'Other / self-described',
  'Prefer not to say',
];

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = ({
  user,
  isDark,
  changeRequests = [],
  onToggleTheme,
  onUpdateUser,
  onSubmitChangeRequest,
  onSignOut,
  onOpenLegal,
}) => {
  const [saved, setSaved] = useState(false);

  // Exceptional verified field change request workflow
  const [reqField, setReqField] = useState<'countryCode' | 'email' | 'phone'>('countryCode');
  const [reqValue, setReqValue] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [reqProof, setReqProof] = useState('');
  const [reqChallengeId, setReqChallengeId] = useState<string | null>(null);
  const [reqPreviewOtp, setReqPreviewOtp] = useState<string | null>(null);
  const [reqOtpInput, setReqOtpInput] = useState('');
  const [reqOtpVerified, setReqOtpVerified] = useState(false);
  const [reqNotice, setReqNotice] = useState<string | null>(null);
  const [reqError, setReqError] = useState<string | null>(null);

  const locked = getLockedProfileFields(user);
  const states = getStatesForCountry(user.countryCode);
  const cities = getCitiesForState(user.countryCode, user.stateProvince);
  const myRequests = changeRequests.filter((r) => r.userId === user.uid);

  const handleCountryChange = (code: string) => {
    if (locked.country) return;
    const nextStates = getStatesForCountry(code);
    const firstState = nextStates[0]?.name ?? '';
    const firstCity = firstState ? getCitiesForState(code, firstState)[0]?.name ?? '' : '';
    onUpdateUser({ countryCode: code, stateProvince: firstState, city: firstCity });
  };

  const handleStateChange = (stateName: string) => {
    const nextCities = getCitiesForState(user.countryCode, stateName);
    onUpdateUser({ stateProvince: stateName, city: nextCities[0]?.name ?? '' });
  };

  const handleSendChangeOtp = async () => {
    setReqError(null);
    setReqNotice(null);
    if (!reqValue.trim()) {
      setReqError('Enter the new email address or mobile number first.');
      return;
    }
    const channel = reqField === 'phone' ? 'sms' : 'email';
    const target = reqField === 'countryCode' ? user.email : reqValue.trim();
    try {
      const resp = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, channel, purpose: 'contact_change' }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setReqError(data.error || 'Could not send OTP.');
        return;
      }
      setReqChallengeId(data.challengeId);
      setReqPreviewOtp(data.previewDeliveryCode || null);
      setReqOtpVerified(false);
      setReqNotice(data.message);
    } catch {
      setReqError('Could not reach OTP verification service.');
    }
  };

  const handleVerifyChangeOtp = async () => {
    setReqError(null);
    if (!reqChallengeId || !/^\d{6}$/.test(reqOtpInput.trim())) {
      setReqError('Enter the 6-digit OTP code.');
      return;
    }
    try {
      const resp = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: reqChallengeId, code: reqOtpInput.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.verified) {
        setReqError(data.error || 'OTP invalid.');
        return;
      }
      setReqOtpVerified(true);
      setReqNotice('OTP confirmed. You may now submit this exceptional change request for policy review.');
    } catch {
      setReqError('Could not verify OTP.');
    }
  };

  const handleSubmitChange = (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    setReqNotice(null);
    if (!reqValue.trim() || !reqReason.trim()) {
      setReqError('Provide the requested new value and reason for change.');
      return;
    }
    if (!reqOtpVerified) {
      setReqError('Complete OTP verification before submitting an exceptional verified-detail change.');
      return;
    }
    const currentValue =
      reqField === 'countryCode' ? user.countryCode : reqField === 'email' ? user.email : user.phone;
    const now = new Date().toISOString();
    onSubmitChangeRequest?.({
      id: `chg-${Date.now()}`,
      userId: user.uid,
      userName: user.displayName,
      field: reqField,
      currentValue,
      requestedValue: reqValue.trim(),
      reason: reqReason.trim(),
      supportingProofName: reqProof.trim() || undefined,
      newContactOtpVerified: true,
      status: 'pending_review',
      createdAt: now,
      updatedAt: now,
    });
    setReqValue('');
    setReqReason('');
    setReqProof('');
    setReqChallengeId(null);
    setReqPreviewOtp(null);
    setReqOtpInput('');
    setReqOtpVerified(false);
    setReqNotice('Request submitted to Verification Admin queue. Historical votes remain permanently unchanged.');
  };

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(user, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WEOPINION-account-export-${user.uid}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Account, Verified Details &amp; Privacy
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Verified primary fields are locked to preserve voting integrity. Voluntary demographic attributes are strictly aggregate-only.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>

      {/* Verification Badge & Status */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400" aria-hidden="true" />
            Verification Status &amp; Official Badge
          </h2>
          <VerificationBadge
            role={user.role}
            orgCategoryGroup={user.orgCategoryGroup}
            orgSubType={user.orgSubType}
            verificationStatus={user.verificationStatus}
            emailVerified={user.emailVerified}
            phoneVerified={user.phoneVerified}
            personnelStatus={user.personnelStatus}
            affiliatedOrgName={user.affiliatedOrgName}
            affiliatedOrgCategory={user.affiliatedOrgCategory}
            mode="full"
          />
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
          <span>Email: <strong className="text-slate-900 dark:text-white">{user.emailVerified ? 'Verified & Locked' : 'Unverified'}</strong></span>
          <span>Mobile: <strong className="text-slate-900 dark:text-white">{user.phoneVerified ? 'Verified & Locked' : 'Pending OTP'}</strong></span>
          <span>Country: <strong className="text-slate-900 dark:text-white">{locked.country ? 'Verified & Locked' : 'Editable until verified'}</strong></span>
          <span>Plan: <strong className="text-slate-900 dark:text-white">{user.planTier}</strong></span>
        </div>
      </section>

      {/* Locked Verified Primary Fields */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          Locked Primary Identity Fields
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Registered Country</span>
              {locked.country && <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold"><Lock className="w-3 h-3" /> Locked</span>}
            </div>
            <div className="font-semibold text-sm text-slate-900 dark:text-white">
              {getCountryByCode(user.countryCode).flag} {getCountryByCode(user.countryCode).name} ({user.countryCode})
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Email Address</span>
              {locked.email && <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold"><CheckCircle2 className="w-3 h-3" /> Verified</span>}
            </div>
            <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">{user.email}</div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-3 space-y-1">
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
              <span>Mobile Number</span>
              {locked.phone && <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold"><CheckCircle2 className="w-3 h-3" /> Verified</span>}
            </div>
            <div className="font-semibold text-sm text-slate-900 dark:text-white">{user.phone || 'Not set'}</div>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Ordinary profile settings cannot alter verified email, mobile number, or registered country. Use the Exceptional Change Request panel below for legitimate relocations or lost-contact updates.
        </p>
      </section>

      {/* Exceptional Change Request Panel */}
      <section className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Exceptional Verified-Detail Change Request
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Requires additional identity proof, OTP confirmation, and administrator approval. Country changes never rewrite historical votes or past poll eligibility.
            </p>
          </div>
        </div>

        {reqError && (
          <div role="alert" className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
            {reqError}
          </div>
        )}
        {reqNotice && (
          <div role="status" className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
            {reqNotice}
          </div>
        )}

        <form onSubmit={handleSubmitChange} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <label className="space-y-1 text-slate-700 dark:text-slate-300">
            <span>Field to Change</span>
            <select
              value={reqField}
              onChange={(e) => {
                setReqField(e.target.value as 'countryCode' | 'email' | 'phone');
                setReqValue('');
                setReqOtpVerified(false);
                setReqChallengeId(null);
              }}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            >
              <option value="countryCode">Registered Country (Relocation)</option>
              <option value="email">Verified Email Address</option>
              <option value="phone">Verified Mobile Number</option>
            </select>
          </label>

          <label className="space-y-1 text-slate-700 dark:text-slate-300">
            <span>Requested New Value</span>
            {reqField === 'countryCode' ? (
              <select
                value={reqValue}
                onChange={(e) => setReqValue(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              >
                <option value="">Select new country…</option>
                {EXTENDED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.flag} {c.name} ({c.code})</option>
                ))}
              </select>
            ) : (
              <input
                type={reqField === 'email' ? 'email' : 'text'}
                value={reqValue}
                onChange={(e) => setReqValue(e.target.value)}
                placeholder={reqField === 'email' ? 'new-email@domain.com' : '+44 7700 900123'}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            )}
          </label>

          <label className="sm:col-span-2 space-y-1 text-slate-700 dark:text-slate-300">
            <span>Reason for Change *</span>
            <input
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
              placeholder="e.g. Permanent relocation, lost access to previous SIM/email"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            />
          </label>

          <label className="space-y-1 text-slate-700 dark:text-slate-300">
            <span>Supporting Proof Reference (optional)</span>
            <input
              value={reqProof}
              onChange={(e) => setReqProof(e.target.value)}
              placeholder="utility-bill.pdf / relocation-letter.pdf"
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            />
          </label>

          <div className="flex flex-col justify-end gap-2">
            {!reqOtpVerified ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSendChangeOtp}
                  className="px-3 py-2 rounded-lg border border-blue-600 text-blue-600 dark:text-cyan-400 dark:border-cyan-400 font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                >
                  {reqChallengeId ? 'Resend OTP' : 'Send OTP'}
                </button>
                {reqChallengeId && (
                  <>
                    <input
                      value={reqOtpInput}
                      onChange={(e) => setReqOtpInput(e.target.value)}
                      maxLength={6}
                      placeholder="6-digit OTP"
                      className="w-28 px-2 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] font-mono text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={handleVerifyChangeOtp}
                      className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer"
                    >
                      Verify
                    </button>
                  </>
                )}
              </div>
            ) : (
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Security OTP Verified
              </span>
            )}
            {reqPreviewOtp && !reqOtpVerified && (
              <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300">
                Preview OTP: <strong>{reqPreviewOtp}</strong>
              </span>
            )}
          </div>

          <div className="sm:col-span-2 flex justify-end pt-1">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-amber-600 text-white font-semibold hover:bg-amber-700 cursor-pointer"
            >
              Submit Request for Policy Approval
            </button>
          </div>
        </form>

        {myRequests.length > 0 && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="font-semibold text-slate-900 dark:text-white">Your Change Request History</div>
            {myRequests.map((r) => (
              <div key={r.id} className="flex flex-wrap justify-between gap-2 text-slate-600 dark:text-slate-300">
                <span>
                  {r.field}: <strong>{r.currentValue}</strong> → <strong>{r.requestedValue}</strong> ({r.reason})
                </span>
                <span className="font-semibold capitalize">{r.status.replace('_', ' ')}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Editable Preferences & Location Sub-region */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Display Preferences &amp; Regional Settings
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span>Full Name</span>
            <input
              type="text"
              value={user.fullName}
              onChange={(e) => onUpdateUser({ fullName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span>Display Name</span>
            <input
              type="text"
              value={user.displayName}
              onChange={(e) => onUpdateUser({ displayName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            />
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span>Registered Country {locked.country ? '(Locked)' : ''}</span>
            <select
              disabled={locked.country}
              value={user.countryCode}
              onChange={(e) => handleCountryChange(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white disabled:opacity-60"
            >
              {EXTENDED_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name} ({c.code})
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span>Account Type (Preview Switcher)</span>
            <select
              value={user.role}
              onChange={(e) => onUpdateUser({ role: e.target.value as AccountRole })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            >
              <option value="individual">Individual User (Non-commercial)</option>
              <option value="company">Company Account (Paid Polls)</option>
              <option value="brand">Brand Account (Paid Polls)</option>
              <option value="advertiser">Advertiser Account</option>
              <option value="admin">Master Super Admin</option>
            </select>
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span>State / Province</span>
            {states.length > 0 ? (
              <select
                value={user.stateProvince}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              >
                <option value="">Select state / province</option>
                {states.map((st) => (
                  <option key={st.code} value={st.name}>{st.name}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={user.stateProvince}
                onChange={(e) => onUpdateUser({ stateProvince: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            )}
          </label>

          <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
            <span>City</span>
            {cities.length > 0 ? (
              <select
                value={user.city}
                onChange={(e) => onUpdateUser({ city: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              >
                <option value="">Select city</option>
                {cities.map((ct) => (
                  <option key={ct.name} value={ct.name}>{ct.name}</option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={user.city}
                onChange={(e) => onUpdateUser({ city: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            )}
          </label>
        </div>

        {/* Voluntary Consent-Gated Demographics */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Voluntary Demographic Profile (Optional)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Included in research reports strictly as anonymized, minimum-threshold aggregates when consent is enabled.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <span>Age Group</span>
              <select
                value={user.ageGroup || 'Prefer not to say'}
                onChange={(e) => onUpdateUser({ ageGroup: e.target.value as AgeGroup })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              >
                {AGE_GROUPS.map((ag) => <option key={ag} value={ag}>{ag}</option>)}
              </select>
            </label>
            <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <span>Gender</span>
              <select
                value={user.gender || 'Prefer not to say'}
                onChange={(e) => onUpdateUser({ gender: e.target.value as GenderOption })}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              >
                {GENDER_OPTIONS.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </label>
          </div>
          <label className="inline-flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={Boolean(user.demographicConsent)}
              onChange={(e) => onUpdateUser({ demographicConsent: e.target.checked })}
            />
            <span>I consent to anonymized aggregate demographic reporting.</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => {
              setSaved(true);
              setTimeout(() => setSaved(false), 2500);
            }}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Preferences
          </button>
          {saved && <span className="text-xs text-emerald-700 dark:text-emerald-400">Preferences saved.</span>}
        </div>
      </section>

      {/* Privacy & Data Rights */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Data Rights, Legal Policies &amp; Session
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Export your account record (JSON), review DPDP/GDPR policies, or sign out.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportData}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export My Data
          </button>
          <button
            type="button"
            onClick={onOpenLegal}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Policies
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      </section>
    </div>
  );
};
