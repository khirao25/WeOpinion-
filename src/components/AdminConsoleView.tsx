import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Globe2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  AccountDirectoryEntry,
  AuditLogEntry,
  EmergencyControls,
  ModerationAppeal,
  ModerationItem,
  OrganizationApplication,
  OrgPersonnelRecord,
  OrgVerificationStatus,
  PlatformConfig,
  Poll,
  TransactionRecord,
  VerificationChangeRequest,
} from '../types';
import { ADMIN_ROLE_CATALOG } from '../data/plans';
import { COUNTRIES, EXTENDED_COUNTRIES } from '../data/countries';
import { GEO_HIERARCHY } from '../data/geography';
import { type GlobalCategory } from '../data/categories';
import {
  getOrgGroupSpec,
  getOrgSubTypeLabel,
  ORG_VERIFICATION_STATUS_META,
} from '../data/organizations';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { ALL_BADGE_KEYS, BADGE_SPECS } from '../utils/authBadges';
import { VerificationBadge } from './VerificationBadge';
import { BrandMark } from './BrandMark';

interface AdminConsoleViewProps {
  config: PlatformConfig;
  polls: Poll[];
  accounts: AccountDirectoryEntry[];
  transactions: TransactionRecord[];
  moderationQueue: ModerationItem[];
  auditLogs: AuditLogEntry[];
  orgApplications?: OrganizationApplication[];
  categories?: GlobalCategory[];
  changeRequests?: VerificationChangeRequest[];
  orgPersonnel?: OrgPersonnelRecord[];
  moderationAppeals?: ModerationAppeal[];
  onUpdateConfig: (next: PlatformConfig, auditReason?: string) => void;
  onUpdateEmergencyControls: (next: EmergencyControls, reason: string) => void;
  onUpdateAccount: (uid: string, patch: Partial<AccountDirectoryEntry>, reason: string) => void;
  onResolveModeration: (id: string, decision: 'approved' | 'removed' | 'escalated') => void;
  onUpdateOrgApplication?: (id: string, status: OrgVerificationStatus, adminNote?: string) => void;
  onToggleCategoryFlag?: (catId: string, flag: 'featured' | 'restricted' | 'archived') => void;
  onReviewChangeRequest?: (id: string, status: 'approved' | 'rejected', reviewerNote: string) => void;
  onAdminUpdatePersonnelStatus?: (id: string, status: OrgPersonnelRecord['affiliationStatus']) => void;
  onResolveAppeal?: (id: string, status: 'upheld' | 'restored', adminDecisionNote: string) => void;
}

type AdminTab =
  | 'overview'
  | 'accounts'
  | 'trust_auth'
  | 'orgs_taxonomy'
  | 'geo'
  | 'billing'
  | 'roles_ai'
  | 'emergency';

export const AdminConsoleView: React.FC<AdminConsoleViewProps> = ({
  config,
  polls,
  accounts,
  transactions,
  moderationQueue,
  auditLogs,
  orgApplications = [],
  categories = [],
  changeRequests = [],
  orgPersonnel = [],
  moderationAppeals = [],
  onUpdateConfig,
  onUpdateEmergencyControls,
  onUpdateAccount,
  onResolveModeration,
  onUpdateOrgApplication,
  onToggleCategoryFlag,
  onReviewChangeRequest,
  onAdminUpdatePersonnelStatus,
  onResolveAppeal,
}) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [pricingDraft, setPricingDraft] = useState(config.companyPricing);
  const [privacyFloor, setPrivacyFloor] = useState(config.privacyThresholdMinVotes);
  const [crossMultiplier, setCrossMultiplier] = useState(config.crossSegmentPrivacyMultiplier);
  const [aiDraft, setAiDraft] = useState(config.aiConfig);
  const [emergencyReason, setEmergencyReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [healthStatus, setHealthStatus] = useState<{
    gemini: boolean;
    razorpay: boolean;
    stripe: boolean;
    emailOtpGateway?: boolean;
    smsOtpGateway?: boolean;
  } | null>(null);

  useEffect(() => {
    setPricingDraft(config.companyPricing);
    setPrivacyFloor(config.privacyThresholdMinVotes);
    setCrossMultiplier(config.crossSegmentPrivacyMultiplier);
    setAiDraft(config.aiConfig);
  }, [config]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        if (d?.integrations) setHealthStatus(d.integrations);
      })
      .catch(() => setHealthStatus(null));
  }, []);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const filteredPolls = useMemo(() => {
    return polls.filter((p) => {
      if (countryFilter !== 'ALL' && !p.isWorldwide && !p.distributionCountries.includes(countryFilter)) {
        return false;
      }
      if (roleFilter !== 'ALL' && p.creatorRole !== roleFilter) return false;
      return true;
    });
  }, [polls, countryFilter, roleFilter]);

  const filteredTxns = useMemo(() => {
    return transactions.filter((t) => {
      if (countryFilter !== 'ALL' && !t.isWorldwide && !t.countries.includes(countryFilter)) {
        return false;
      }
      if (roleFilter !== 'ALL' && t.accountRole !== roleFilter) return false;
      return true;
    });
  }, [transactions, countryFilter, roleFilter]);

  const grossBillings = filteredTxns.reduce((s, t) => s + t.totalUsd, 0);
  const taxesCollected = filteredTxns.reduce((s, t) => s + t.taxUsd, 0);
  const netRevenue = grossBillings - taxesCollected;
  const totalVotes = filteredPolls.reduce((s, p) => s + p.totalVotes, 0);

  const toggleEmergencyFlag = async (key: keyof Pick<
    EmergencyControls,
    | 'disablePollPublishing'
    | 'disableVoting'
    | 'pauseCompanyPublishing'
    | 'pauseAdvertising'
    | 'suspendPayments'
    | 'allowIndividualForeignTargeting'
  >) => {
    const reason =
      emergencyReason.trim() ||
      `Super Admin toggled ${key} to ${!config.emergencyControls[key]}`;
    const nextControls: EmergencyControls = {
      ...config.emergencyControls,
      [key]: !config.emergencyControls[key],
      lastUpdatedAt: new Date().toISOString(),
      lastUpdatedBy: 'Master Super Admin',
      lastReason: reason,
    };
    onUpdateEmergencyControls(nextControls, reason);
    try {
      await fetch('/api/super-admin/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actor: 'Master Super Admin',
          reason,
          controls: {
            disablePollPublishing: nextControls.disablePollPublishing,
            disableVoting: nextControls.disableVoting,
            pauseCompanyPublishing: nextControls.pauseCompanyPublishing,
            pauseAdvertising: nextControls.pauseAdvertising,
            suspendPayments: nextControls.suspendPayments,
            allowIndividualForeignTargeting: nextControls.allowIndividualForeignTargeting,
            restrictedCountries: nextControls.restrictedCountries,
            restrictedStates: nextControls.restrictedStates,
          },
        }),
      });
    } catch {
      // UI state remains updated locally; server retry recommended on network error
    }
    showNotice(`Updated ${key} (${nextControls[key] ? 'ACTIVE' : 'OFF'}) and logged to audit trail.`);
  };

  const toggleCountryRestriction = async (code: string) => {
    const current = config.emergencyControls.restrictedCountries;
    const exists = current.includes(code);
    const nextCountries = exists ? current.filter((c) => c !== code) : [...current, code];
    const reason = exists
      ? `Restored poll participation in ${code}`
      : `Temporarily restricted poll participation in ${code}`;
    const nextControls: EmergencyControls = {
      ...config.emergencyControls,
      restrictedCountries: nextCountries,
      lastUpdatedAt: new Date().toISOString(),
      lastUpdatedBy: 'Master Super Admin',
      lastReason: reason,
    };
    onUpdateEmergencyControls(nextControls, reason);
    fetch('/api/super-admin/emergency', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        actor: 'Master Super Admin',
        reason,
        controls: {
          disablePollPublishing: nextControls.disablePollPublishing,
          disableVoting: nextControls.disableVoting,
          pauseCompanyPublishing: nextControls.pauseCompanyPublishing,
          pauseAdvertising: nextControls.pauseAdvertising,
          suspendPayments: nextControls.suspendPayments,
          allowIndividualForeignTargeting: nextControls.allowIndividualForeignTargeting,
          restrictedCountries: nextControls.restrictedCountries,
          restrictedStates: nextControls.restrictedStates,
        },
      }),
    }).catch(() => {});
    showNotice(reason);
  };

  const toggleStateRestriction = (stateName: string) => {
    const current = config.emergencyControls.restrictedStates;
    const exists = current.includes(stateName);
    const nextStates = exists ? current.filter((s) => s !== stateName) : [...current, stateName];
    const reason = exists
      ? `Restored state/province access: ${stateName}`
      : `Restricted state/province access: ${stateName}`;
    onUpdateEmergencyControls(
      {
        ...config.emergencyControls,
        restrictedStates: nextStates,
        lastUpdatedAt: new Date().toISOString(),
        lastUpdatedBy: 'Master Super Admin',
        lastReason: reason,
      },
      reason
    );
    showNotice(reason);
  };

  const savePricing = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig(
      {
        ...config,
        privacyThresholdMinVotes: Math.max(1, privacyFloor),
        crossSegmentPrivacyMultiplier: Math.max(1, crossMultiplier),
        companyPricing: {
          ...pricingDraft,
          baseSingleCountryUsd: Math.max(1, pricingDraft.companyBaseFeeUsd),
        },
      },
      'Updated commercial fee schedule & privacy suppression floors'
    );
    showNotice('Pricing & privacy configuration applied live.');
  };

  const saveAiConfig = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({ ...config, aiConfig: aiDraft }, 'Updated AI moderation & model config');
    showNotice('AI configuration saved.');
  };

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'accounts', label: 'Accounts' },
    { id: 'trust_auth', label: 'Trust, Badges & Auth' },
    { id: 'orgs_taxonomy', label: 'Orgs, Categories & Languages' },
    { id: 'geo', label: 'Geo & Regions' },
    { id: 'billing', label: 'Billing & Plans' },
    { id: 'roles_ai', label: 'Roles & AI' },
    { id: 'emergency', label: 'Monitoring & Emergency' },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Master Super Admin Control Panel
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Central authority for global geo-fencing, accounts, configurable commercial pricing, 9-role RBAC, AI settings, and emergency kill switches.
          </p>
        </div>
        {notice && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
            {notice}
          </p>
        )}
      </div>

      {/* Super Admin Security Provisioning Notice */}
      <div className="rounded-xl border border-blue-200 dark:border-cyan-900/60 bg-blue-50/70 dark:bg-cyan-950/20 p-4 flex items-start gap-3 text-xs text-slate-700 dark:text-slate-300">
        <Lock className="w-4 h-4 text-blue-700 dark:text-cyan-400 shrink-0 mt-0.5" />
        <span>
          <strong className="text-slate-900 dark:text-white">Master Super Admin Security:</strong>{' '}
          No hardcoded passwords exist in source code. Production bootstrap requires server-provisioned verified email claims in Firebase Rules plus mandatory MFA via Firebase Auth Console.
        </span>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by country"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-900 dark:text-white"
            >
              <option value="ALL">All Countries</option>
              {COUNTRIES.slice(0, 12).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by account role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-900 dark:text-white"
            >
              <option value="ALL">All Account Types</option>
              <option value="individual">Individual</option>
              <option value="company">Company</option>
              <option value="brand">Brand</option>
              <option value="advertiser">Advertiser</option>
            </select>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Polls (Filtered)', value: filteredPolls.length.toString() },
              { label: 'Verified Votes', value: totalVotes.toLocaleString() },
              { label: 'Gross Billings', value: `$${grossBillings.toFixed(2)}` },
              { label: 'Net Revenue (Ex. Tax)', value: `$${netRevenue.toFixed(2)}` },
              { label: 'Managed Accounts', value: accounts.length.toString() },
              { label: 'Open Moderation Flags', value: moderationQueue.filter((m) => m.status === 'open').length.toString() },
              { label: 'Collected Taxes / GST', value: `$${taxesCollected.toFixed(2)}` },
              { label: 'Restricted Countries', value: config.emergencyControls.restrictedCountries.length.toString() },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-4"
              >
                <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
                <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          {/* Human-in-the-loop Moderation Queue */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Commercial Violations & Verification Queue
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {moderationQueue.map((item) => (
                <div key={item.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.title}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {item.targetType} · AI risk score:{' '}
                      <span className="font-mono tabular-nums font-semibold">{item.riskScore}/100</span> · Status: {item.status}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.aiNote}</p>
                  </div>
                  {item.status === 'open' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onResolveModeration(item.id, 'approved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveModeration(item.id, 'removed')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: ACCOUNTS DIRECTORY */}
      {tab === 'accounts' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Users, Companies, Brands & Advertisers
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 text-left font-medium">Account</th>
                  <th className="py-2 text-left font-medium">Role</th>
                  <th className="py-2 text-left font-medium">Location</th>
                  <th className="py-2 text-left font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {accounts.map((acc) => (
                  <tr key={acc.uid}>
                    <td className="py-3">
                      <p className="font-semibold text-slate-900 dark:text-white">{acc.name}</p>
                      <p className="text-slate-500">{acc.email}</p>
                    </td>
                    <td className="py-3 capitalize text-slate-700 dark:text-slate-300">{acc.role}</td>
                    <td className="py-3 text-slate-600 dark:text-slate-400">
                      {acc.countryCode} · {acc.stateProvince} · {acc.city}
                    </td>
                    <td className="py-3 text-slate-700 dark:text-slate-300 capitalize">
                      {acc.suspended ? 'Suspended' : acc.verificationStatus}
                    </td>
                    <td className="py-3 text-right space-x-2 whitespace-nowrap">
                      {acc.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAccount(acc.uid, { verificationStatus: 'verified' }, `Verified ${acc.name}`)
                          }
                          className="px-2.5 py-1 rounded border border-emerald-400 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                        >
                          Verify
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateAccount(
                            acc.uid,
                            { suspended: !acc.suspended },
                            `${acc.suspended ? 'Reactivated' : 'Suspended'} ${acc.name}`
                          )
                        }
                        className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        {acc.suspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TAB 2B: TRUST, VERIFICATION CHANGE REQUESTS, PERSONNEL, APPEALS, BADGES & BRANDING */}
      {tab === 'trust_auth' && (
        <div className="space-y-6">
          {/* Verified Country / Email / Mobile Exceptional Change Requests */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Verified Identity Change Requests ({changeRequests.length})
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Approved changes update future eligibility only; historical votes remain immutable.
              </span>
            </div>

            {changeRequests.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No exceptional change requests in queue.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {changeRequests.map((req) => (
                  <div key={req.id} className="py-3.5 flex flex-wrap items-start justify-between gap-4 text-xs">
                    <div className="space-y-1 max-w-2xl">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {req.userName} ·{' '}
                        <span>
                          {req.field === 'countryCode'
                            ? 'Registered Country'
                            : req.field === 'phone'
                            ? 'Mobile Number'
                            : 'Email Address'}
                        </span>:{' '}
                        <span className="font-mono text-slate-500">{req.currentValue}</span> →{' '}
                        <span className="font-mono text-blue-700 dark:text-cyan-400">{req.requestedValue}</span>
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">{req.reason}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Proof ref: <span className="font-mono">{req.supportingProofName || 'Provided'}</span> · New contact OTP:{' '}
                        <strong>{req.newContactOtpVerified ? 'Verified' : 'Pending'}</strong> · Status:{' '}
                        <strong className="uppercase">{req.status.replace('_', ' ')}</strong>
                      </p>
                      {req.adminNote && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          Decision note: {req.adminNote}
                        </p>
                      )}
                    </div>
                    {req.status === 'pending_review' && onReviewChangeRequest && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onReviewChangeRequest(req.id, 'approved', 'Identity proof & OTP verified by Master Super Admin.');
                            showNotice(`Approved ${req.field} change for ${req.userName}.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                        >
                          Approve Change
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onReviewChangeRequest(req.id, 'rejected', 'Insufficient proof or policy conflict.');
                            showNotice(`Rejected ${req.field} change for ${req.userName}.`);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-rose-400 text-rose-700 dark:text-rose-300 font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Linked Organization Personnel Oversight */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Linked Organization Personnel &amp; Representatives ({orgPersonnel.length})
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Revoking affiliation removes badge &amp; org permissions while preserving personal accounts.
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {orgPersonnel.map((p) => (
                <div key={p.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">{p.fullName}</span>
                      {p.affiliationStatus === 'active' && (
                        <VerificationBadge
                          role="individual"
                          verificationStatus="verified"
                          affiliatedOrgName={p.orgName}
                          affiliatedOrgCategory={p.orgBadgeCategory}
                          personnelStatus="active"
                          mode="compact"
                        />
                      )}
                      <span className="uppercase text-[10px] font-mono text-slate-500">
                        [{p.affiliationStatus}]
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">
                      {p.designation} · {p.department || 'General'} · {p.orgName} · {p.email}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Role: {p.role} · Permission: {p.permissionLevel} · Emp ID: {p.employeeId || 'N/A'}
                    </p>
                  </div>
                  {onAdminUpdatePersonnelStatus && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {p.affiliationStatus !== 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            onAdminUpdatePersonnelStatus(p.id, 'active');
                            showNotice(`Activated personnel affiliation for ${p.fullName}.`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                        >
                          Activate
                        </button>
                      )}
                      {p.affiliationStatus === 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            onAdminUpdatePersonnelStatus(p.id, 'suspended');
                            showNotice(`Suspended personnel affiliation for ${p.fullName}.`);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300 font-semibold cursor-pointer"
                        >
                          Suspend
                        </button>
                      )}
                      {p.affiliationStatus !== 'revoked' && (
                        <button
                          type="button"
                          onClick={() => {
                            onAdminUpdatePersonnelStatus(p.id, 'revoked');
                            showNotice(`Revoked org affiliation for ${p.fullName}. Personal account preserved.`);
                          }}
                          className="px-2.5 py-1 rounded-lg border border-rose-400 text-rose-700 dark:text-rose-300 font-semibold cursor-pointer"
                        >
                          Revoke Badge
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* AI Moderation Appeals Queue */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                AI Moderation Human Review Appeals ({moderationAppeals.length})
              </h2>
            </div>

            {moderationAppeals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">No open moderation appeals.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {moderationAppeals.map((ap) => (
                  <div key={ap.id} className="py-3.5 flex flex-wrap items-start justify-between gap-4 text-xs">
                    <div className="space-y-1 max-w-2xl">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {ap.targetTitle} ({ap.targetType}) · Status: {ap.status.replace(/_/g, ' ').toUpperCase()}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        AI Rejection Note: {ap.rejectionReason}
                      </p>
                      <p className="text-slate-700 dark:text-slate-200">
                        Appellant ({ap.appellantName}): &ldquo;{ap.appealMessage}&rdquo;
                      </p>
                      {ap.adminDecisionNote && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          Human review: {ap.adminDecisionNote}
                        </p>
                      )}
                    </div>
                    {ap.status === 'pending_human_review' && onResolveAppeal && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResolveAppeal(ap.id, 'restored', 'Human moderator verified educational/compliant context and restored content.');
                            showNotice(`Restored appealed content "${ap.targetTitle}".`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold cursor-pointer"
                        >
                          Restore Content
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onResolveAppeal(ap.id, 'upheld', 'Human moderator confirmed safety policy violation.');
                            showNotice(`Upheld block on "${ap.targetTitle}".`);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-rose-400 text-rose-700 dark:text-rose-300 font-semibold cursor-pointer"
                        >
                          Uphold Block
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 16-Category Verification Badge System Catalog */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  16-Category Verification Badge System &amp; Anti-Spoofing Policy
                </h2>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Color + Icon + Text · Light &amp; Dark High-Contrast · Never Self-Assigned
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ALL_BADGE_KEYS.map((key) => {
                const spec = BADGE_SPECS[key];
                return (
                  <div
                    key={key}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3.5 space-y-2"
                  >
                    <VerificationBadge
                      role="individual"
                      verificationStatus="verified"
                      overrideBadgeKey={key}
                      mode="full"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Accent: <strong className="font-mono text-slate-700 dark:text-slate-200">{spec.hex}</strong> · {spec.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* OTP, Auth Providers, Global Geo Coverage & Brand Asset Suite */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3 text-xs">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Authentication, OTP &amp; Global Geo Coverage
              </h2>
              <div className="space-y-2">
                {[
                  { label: 'Email OTP Gateway (SMTP)', ready: Boolean(healthStatus?.emailOtpGateway), pendingText: 'Sandbox Code Preview (SMTP_* env required)' },
                  { label: 'SMS OTP Gateway (Twilio)', ready: Boolean(healthStatus?.smsOtpGateway), pendingText: 'Sandbox Code Preview (TWILIO_* env required)' },
                  { label: 'Google Sign-In (Firebase)', ready: true, pendingText: 'Active' },
                  { label: 'Email/Password, Apple & Facebook Providers', ready: false, pendingText: 'Enable in Firebase Auth Console' },
                  { label: 'Multimodal AI Moderation (Text + Image)', ready: Boolean(healthStatus?.gemini), pendingText: 'Set GEMINI_API_KEY' },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] px-3 py-2">
                    <span className="text-slate-700 dark:text-slate-200">{row.label}</span>
                    <span className={row.ready ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                      {row.ready ? 'Active' : row.pendingText}
                    </span>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                Global Directory: <strong>{EXTENDED_COUNTRIES.length}</strong> countries &amp; territories loaded · Password policy: min 8 chars with uppercase, lowercase, number, and symbol · OTP TTL: 5 min, 30s resend cooldown, max 5 attempts.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  WEOPINION v3 Brand Identity &amp; Logo Suite
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Official Tagline: &ldquo;Real People. Verified Opinions. Live Insights.&rdquo;
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#060E1F] border border-slate-800 p-4 flex items-center justify-center">
                  <BrandMark variant="horizontal" size={34} />
                </div>
                <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-center justify-center">
                  <BrandMark variant="light" size={34} />
                </div>
                <div className="rounded-xl bg-[#060E1F] border border-slate-800 p-4 flex items-center justify-center">
                  <BrandMark variant="stacked" size={40} />
                </div>
                <div className="rounded-xl bg-slate-100 border border-slate-200 p-4 flex items-center justify-center gap-4">
                  <BrandMark variant="symbol" size={36} />
                  <BrandMark variant="mono" size={36} />
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: GEO & REGION RESTRICTIONS */}
      {tab === 'geo' && (
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Geographic Hierarchy & Live Region Restrictions
            </h2>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Country Availability (Click to temporarily restrict/restore voting & visibility)
            </h3>
            <div className="flex flex-wrap gap-2">
              {COUNTRIES.slice(0, 14).map((c) => {
                const blocked = config.emergencyControls.restrictedCountries.includes(c.code);
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => toggleCountryRestriction(c.code)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      blocked
                        ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                    }`}
                  >
                    {c.flag} {c.name} {blocked ? '(Restricted)' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Supported Country → State/Province → City Tree (Click state to restrict/restore)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {GEO_HIERARCHY.slice(0, 4).map((tree) => (
                <div
                  key={tree.countryCode}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3.5 space-y-2"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{tree.countryCode}</p>
                  <div className="space-y-1.5 text-xs">
                    {tree.states.map((st) => {
                      const restricted = config.emergencyControls.restrictedStates.includes(st.name);
                      return (
                        <div key={st.code} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-slate-700 dark:text-slate-300">
                            <strong>{st.name}</strong>: {st.cities.map((ct) => ct.name).join(', ')}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleStateRestriction(st.name)}
                            className={`text-[11px] font-semibold cursor-pointer ${
                              restricted ? 'text-rose-600 dark:text-rose-400' : 'text-blue-600 dark:text-cyan-400'
                            }`}
                          >
                            {restricted ? 'Restore' : 'Restrict'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: BILLING & PLANS */}
      {tab === 'billing' && (
        <form
          onSubmit={savePricing}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-5"
        >
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Configurable Commercial Fee Schedule & Privacy Thresholds
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 text-xs">
            {[
              { label: 'Company Base ($)', key: 'companyBaseFeeUsd' as const },
              { label: 'Brand Base ($)', key: 'brandBaseFeeUsd' as const },
              { label: 'Advertiser Base ($)', key: 'advertiserBaseFeeUsd' as const },
              { label: 'Primary Country ($)', key: 'countryTargetingFeeUsd' as const },
              { label: 'Extra Country ($)', key: 'additionalCountryUsd' as const },
              { label: 'State Setup ($)', key: 'stateTargetingFeeUsd' as const },
              { label: 'Extra State ($)', key: 'additionalStateUsd' as const },
              { label: 'City Setup ($)', key: 'cityTargetingFeeUsd' as const },
              { label: 'Extra City ($)', key: 'additionalCityUsd' as const },
              { label: 'Worldwide Fee ($)', key: 'worldwideDistributionUsd' as const },
              { label: 'Featured Add-on ($)', key: 'featuredPromotionUsd' as const },
              { label: 'AI Report Add-on ($)', key: 'aiResearchReportUsd' as const },
            ].map((field) => (
              <label key={field.key} className="space-y-1 text-slate-600 dark:text-slate-300">
                <span>{field.label}</span>
                <input
                  type="number"
                  min={0}
                  value={pricingDraft[field.key]}
                  onChange={(e) =>
                    setPricingDraft((prev) => ({
                      ...prev,
                      [field.key]: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </label>
            ))}

            <label className="space-y-1 text-slate-600 dark:text-slate-300">
              <span>Privacy Min Votes</span>
              <input
                type="number"
                min={1}
                value={privacyFloor}
                onChange={(e) => setPrivacyFloor(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-slate-600 dark:text-slate-300">
              <span>Cross-Segment Multiplier</span>
              <input
                type="number"
                min={1}
                max={10}
                value={crossMultiplier}
                onChange={(e) => setCrossMultiplier(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white font-mono tabular-nums"
              />
            </label>
          </div>

          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Save Pricing & Privacy Config
          </button>
        </form>
      )}

      {/* TAB 5: 9-ROLE RBAC & AI CONFIG */}
      {tab === 'roles_ai' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              9-Role Admin Hierarchy & Permission Matrix
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ADMIN_ROLE_CATALOG.map((r) => (
                <div
                  key={r.role}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3.5 space-y-1.5"
                >
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{r.title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{r.scope}</p>
                  <p className="text-[11px] text-blue-700 dark:text-cyan-400">
                    {r.permissions.join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <form
            onSubmit={saveAiConfig}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              AI Configuration & Guardrails
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <label className="space-y-1 text-slate-600 dark:text-slate-300">
                <span>Backend Model Alias</span>
                <input
                  type="text"
                  value={aiDraft.defaultModel}
                  onChange={(e) => setAiDraft((p) => ({ ...p, defaultModel: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white font-mono"
                />
              </label>
              <label className="space-y-1 text-slate-600 dark:text-slate-300">
                <span>Moderation Escalation Score (0–100)</span>
                <input
                  type="number"
                  min={10}
                  max={99}
                  value={aiDraft.moderationThreshold}
                  onChange={(e) => setAiDraft((p) => ({ ...p, moderationThreshold: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </label>
              <label className="space-y-1 text-slate-600 dark:text-slate-300">
                <span>Max Prompt Characters</span>
                <input
                  type="number"
                  min={100}
                  max={2000}
                  value={aiDraft.maxPromptLength}
                  onChange={(e) => setAiDraft((p) => ({ ...p, maxPromptLength: Number(e.target.value) }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white font-mono tabular-nums"
                />
              </label>
            </div>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
            >
              Save AI Settings
            </button>
          </form>
        </div>
      )}

      {/* TAB 6: MONITORING & EMERGENCY CONTROLS */}
      {tab === 'emergency' && (
        <div className="space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Live Service Integration Readiness
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3 text-xs">
              {[
                { label: 'Gemini AI Backend', ok: Boolean(healthStatus?.gemini) },
                { label: 'Email OTP (SMTP)', ok: Boolean(healthStatus?.emailOtpGateway) },
                { label: 'SMS OTP (Twilio)', ok: Boolean(healthStatus?.smsOtpGateway) },
                { label: 'Razorpay Live Gateway', ok: Boolean(healthStatus?.razorpay) },
                { label: 'Stripe Live Gateway', ok: Boolean(healthStatus?.stripe) },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] px-3.5 py-2.5 flex items-center justify-between gap-2"
                >
                  <span className="text-slate-700 dark:text-slate-200">{s.label}</span>
                  <span className={s.ok ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}>
                    {s.ok ? 'Configured' : 'Sandbox'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Emergency Platform Controls (Synced to Backend)
              </h2>
            </div>

            <input
              type="text"
              aria-label="Reason for emergency control change"
              value={emergencyReason}
              onChange={(e) => setEmergencyReason(e.target.value)}
              placeholder="Optional audit reason (e.g., Scheduled maintenance window)"
              className="w-full px-3.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {[
                { key: 'disablePollPublishing' as const, label: 'Disable All Poll Publishing', desc: 'Blocks new polls globally until cleared.' },
                { key: 'disableVoting' as const, label: 'Disable All Voting', desc: 'Pauses ballot submissions platform-wide.' },
                { key: 'pauseCompanyPublishing' as const, label: 'Pause Commercial Publishing', desc: 'Blocks Company, Brand & Advertiser polls.' },
                { key: 'pauseAdvertising' as const, label: 'Pause Advertising Portal', desc: 'Halts ad creation and sponsored delivery.' },
                { key: 'suspendPayments' as const, label: 'Suspend Payments', desc: 'Rejects backend /api/payments/verify calls.' },
                { key: 'allowIndividualForeignTargeting' as const, label: 'Allow Individual Global Targeting', desc: 'Overrides default registered-area lock for individuals.' },
              ].map((sw) => {
                const active = config.emergencyControls[sw.key];
                return (
                  <div
                    key={sw.key}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{sw.label}</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{sw.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleEmergencyFlag(sw.key)}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {active ? 'Active' : 'Enable'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Immutable Audit Log */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              Audit Log
            </h2>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">{log.action}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="text-slate-600 dark:text-slate-300">{log.details}</span>
                  </div>
                  <span className="text-slate-500 font-mono tabular-nums">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'orgs_taxonomy' && (
        <div className="space-y-6">
          {/* Organization Verification Queue */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Organization &amp; Institutional Verification Queue ({orgApplications.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Groups B–I require manual human Verification Admin approval before verified badge issuance.
              </p>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {orgApplications.map((app) => {
                const statusMeta = ORG_VERIFICATION_STATUS_META[app.status] || {
                  label: app.status,
                  tone: 'text-slate-500',
                };
                return (
                  <div key={app.id} className="py-3.5 flex flex-wrap items-start justify-between gap-3 text-xs">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-900 dark:text-white">
                        <span>{app.orgName}</span>
                        <span className={statusMeta.tone}>{statusMeta.label}</span>
                        {app.status === 'approved' && (
                          <VerificationBadge
                            role="company"
                            orgCategoryGroup={app.categoryGroup}
                            orgSubType={app.subType}
                            verificationStatus="verified"
                            mode="compact"
                          />
                        )}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {getOrgGroupSpec(app.categoryGroup).label} · {getOrgSubTypeLabel(app.subType)} · {app.countryCode} {app.city && `(${app.city})`} · Reg: {app.registrationNumber}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Email: {app.officialEmail} ({app.emailOtpVerified ? 'OTP ✓' : 'OTP pending'})
                        {app.officialMobile && ` · Mobile: ${app.officialMobile} (${app.mobileOtpVerified ? 'OTP ✓' : 'OTP pending'})`}
                        {app.freeEmailExceptionRequested && ' · Free-email exception requested'}
                      </div>
                      {app.aiAssessment && (
                        <div className="rounded-lg border border-blue-200 dark:border-cyan-900/50 bg-blue-50/50 dark:bg-cyan-950/20 px-2.5 py-1.5 text-[11px] text-slate-700 dark:text-slate-200">
                          <strong>AI Pre-Check (Risk Score {app.aiAssessment.riskScore}/100 · {app.aiAssessment.recommendation.replace('_', ' ')}):</strong>{' '}
                          {app.aiAssessment.summary} <em>(Human approval required)</em>
                        </div>
                      )}
                      <div className="text-slate-600 dark:text-slate-300">{app.summary}</div>
                      {app.disclosureStatement && (
                        <div className="text-amber-700 dark:text-amber-300">Disclosure: {app.disclosureStatement}</div>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {onUpdateOrgApplication && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrgApplication(app.id, 'approved', 'Verified manually by Verification Admin.');
                              showNotice(`Approved ${app.orgName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrgApplication(app.id, 'manual_review', 'Escalated to senior Verification Admin.');
                              showNotice(`Moved ${app.orgName} to Manual Review.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-blue-400 text-blue-700 dark:text-cyan-300 font-semibold cursor-pointer"
                          >
                            Manual Review
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrgApplication(app.id, 'additional_info_required', 'Upload signed official mandate.');
                              showNotice(`Requested additional info from ${app.orgName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300 font-semibold cursor-pointer"
                          >
                            Request Info
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrgApplication(app.id, 'rejected', 'Insufficient verification documentation.');
                              showNotice(`Rejected ${app.orgName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-rose-400 text-rose-700 dark:text-rose-300 font-semibold cursor-pointer"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateOrgApplication(app.id, 'suspended', 'Organization badge suspended pending audit.');
                              showNotice(`Suspended ${app.orgName}.`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-slate-700 dark:text-slate-300 font-semibold cursor-pointer"
                          >
                            Suspend
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Strict Poll Validity & Social Sharing Controls */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-xs">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Poll Validity (7–30 Days) &amp; Social Sharing Metadata
              </h2>
              <p className="text-slate-600 dark:text-slate-300">
                Allowed durations: <strong>{(config.allowedPollDurations || [7, 10, 14, 21, 30]).join(', ')} days</strong> · Hard UTC cap: <strong>30 days</strong> · Server-rendered OG cards: <strong>/share/:pollId</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = !(config.socialSharingEnabled ?? true);
                onUpdateConfig({ ...config, socialSharingEnabled: next }, `Toggled social sharing previews to ${next}`);
                showNotice(`Social sharing previews ${next ? 'enabled' : 'disabled'}.`);
              }}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Social Previews: {(config.socialSharingEnabled ?? true) ? 'Enabled' : 'Disabled'}
            </button>
          </section>

          {/* 42 Global Categories Manager */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Global Category Taxonomy ({categories.length} Categories)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Toggle featured, restricted, or archived status across all 42 categories.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto pr-1">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] p-3 text-xs space-y-2"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">{cat.name}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">{cat.group}</div>
                  </div>
                  {onToggleCategoryFlag && (
                    <div className="flex flex-wrap gap-1.5">
                      {(['featured', 'restricted', 'archived'] as const).map((flag) => {
                        const on = Boolean(cat[flag]);
                        return (
                          <button
                            key={flag}
                            type="button"
                            onClick={() => onToggleCategoryFlag(cat.id, flag)}
                            className={`px-2 py-0.5 rounded border text-[10px] font-semibold capitalize cursor-pointer ${
                              on
                                ? 'bg-blue-600 text-white border-blue-600'
                                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {flag}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* 38 Languages Manager */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Multilingual Platform Support ({SUPPORTED_LANGUAGES.length} Languages · LTR &amp; RTL)
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const enabledList = config.enabledLanguages || SUPPORTED_LANGUAGES.map((l) => l.code);
                const enabled = enabledList.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      const next = enabled
                        ? enabledList.filter((c) => c !== lang.code)
                        : [...enabledList, lang.code];
                      if (next.length === 0) return;
                      onUpdateConfig({ ...config, enabledLanguages: next }, `Toggled language ${lang.code}`);
                    }}
                    className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                      enabled
                        ? 'border-blue-500/60 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-cyan-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-500 opacity-60'
                    }`}
                  >
                    {lang.nativeName} ({lang.code}){lang.dir === 'rtl' ? ' · RTL' : ''}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
