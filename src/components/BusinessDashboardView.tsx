import React, { useState } from 'react';
import { ArrowUpRight, FileText, Plus, ShieldCheck, UserMinus, Users } from 'lucide-react';
import type {
  OrgPersonnelRecord,
  Poll,
  TeamMember,
  TransactionRecord,
  UserProfile,
} from '../types';
import { getCountryByCode } from '../data/countries';
import { VerificationBadge } from './VerificationBadge';

interface BusinessDashboardViewProps {
  user: UserProfile;
  polls: Poll[];
  transactions: TransactionRecord[];
  teamMembers: TeamMember[];
  personnel?: OrgPersonnelRecord[];
  onCreatePoll: () => void;
  onOpenReport: (poll: Poll) => void;
  onOpenAdvertiser: () => void;
  onInviteMember: (email: string, permission: TeamMember['permission']) => void;
  onInvitePersonnel?: (record: OrgPersonnelRecord) => void;
  onUpdatePersonnelStatus?: (id: string, status: OrgPersonnelRecord['affiliationStatus']) => void;
}

export const BusinessDashboardView: React.FC<BusinessDashboardViewProps> = ({
  user,
  polls,
  transactions,
  teamMembers,
  personnel = [],
  onCreatePoll,
  onOpenReport,
  onOpenAdvertiser,
  onInviteMember,
  onInvitePersonnel,
  onUpdatePersonnelStatus,
}) => {
  const [fullName, setFullName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMobile, setInviteMobile] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [inviteRole, setInviteRole] = useState<OrgPersonnelRecord['role']>('representative');
  const [invitePerm, setInvitePerm] = useState<OrgPersonnelRecord['permissionLevel']>('editor');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const companyPolls = polls.filter((p) => p.creatorRole === 'company' || p.creatorRole === 'brand');
  const totalSpend = transactions.reduce((sum, t) => sum + t.totalUsd, 0);

  const orgBadgeCat: OrgPersonnelRecord['orgBadgeCategory'] =
    user.role === 'brand' ? 'brand' : user.role === 'advertiser' ? 'advertiser' : 'company';

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteEmail.includes('@') || !fullName.trim()) {
      setFormNotice('Employee full name and official email are required.');
      return;
    }
    const now = new Date().toISOString();
    const mappedTeamPerm: TeamMember['permission'] =
      inviteRole === 'publisher' ? 'publisher' : inviteRole === 'analyst' ? 'analyst' : 'report_viewer';
    onInviteMember(inviteEmail.trim(), mappedTeamPerm);

    onInvitePersonnel?.({
      id: `pers-${Date.now()}`,
      orgId: 'org-aurelia',
      orgName: user.companyName || user.displayName,
      orgCategoryGroup: user.orgCategoryGroup || 'B_commercial',
      orgBadgeCategory: orgBadgeCat,
      employeeId: employeeId.trim() || `EMP-${Math.floor(100 + Math.random() * 900)}`,
      fullName: fullName.trim(),
      email: inviteEmail.trim().toLowerCase(),
      mobile: inviteMobile.trim() || '+91 —',
      designation: designation.trim() || 'Authorized Representative',
      department: department.trim() || 'Operations',
      role: inviteRole,
      permissionLevel: invitePerm,
      affiliationStatus: 'invited',
      verificationStatus: 'pending_otp',
      invitedAt: now,
      updatedAt: now,
    });

    setFullName('');
    setInviteEmail('');
    setInviteMobile('');
    setDesignation('');
    setDepartment('');
    setEmployeeId('');
    setFormNotice('Personnel invitation sent. Employee must verify their own email & mobile OTP to activate affiliation badge.');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Organization Dashboard
            </h1>
            <VerificationBadge
              role={user.role}
              orgCategoryGroup={user.orgCategoryGroup}
              orgSubType={user.orgSubType}
              verificationStatus={user.verificationStatus}
              mode="full"
            />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {user.companyName || user.displayName} · Verification status: {user.verificationStatus}
            {' · '}Linked personnel &amp; enterprise campaign control
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenAdvertiser}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Advertiser Portal
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onCreatePoll}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New Paid Poll
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Campaigns', value: companyPolls.length.toString() },
          { label: 'Total Verified Votes', value: companyPolls.reduce((s, p) => s + p.totalVotes, 0).toLocaleString() },
          { label: 'Verified Spend', value: `$${totalSpend.toFixed(2)}` },
          { label: 'Linked Personnel', value: personnel.filter((p) => p.affiliationStatus !== 'revoked').length.toString() },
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

      {/* Linked Organization Personnel & Affiliation Badges */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600 dark:text-cyan-400" aria-hidden="true" />
              Linked Organization Personnel &amp; Representatives
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Affiliation badges indicate verified association — not official spokesperson authority. Revoking access removes the badge while preserving the individual&apos;s personal account.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Connected to org record
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {personnel.map((p) => (
            <div key={p.id} className="py-3 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{p.fullName}</span>
                  <span className="font-mono text-[10px] text-slate-500">({p.employeeId})</span>
                  {p.affiliationStatus === 'active' && (
                    <VerificationBadge
                      role="individual"
                      verificationStatus="verified"
                      personnelStatus="active"
                      affiliatedOrgName={p.orgName}
                      affiliatedOrgCategory={p.orgBadgeCategory}
                      mode="full"
                    />
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-300">
                  {p.designation} · {p.department} · {p.email} · {p.mobile}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 capitalize">
                  Role: {p.role.replace('_', ' ')} · Permission: {p.permissionLevel} · Affiliation: <strong>{p.affiliationStatus}</strong> · Verification: {p.verificationStatus.replace('_', ' ')}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.affiliationStatus === 'invited' && (
                  <button
                    type="button"
                    onClick={() => onUpdatePersonnelStatus?.(p.id, 'active')}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    Approve Affiliation
                  </button>
                )}
                {p.affiliationStatus === 'active' && (
                  <button
                    type="button"
                    onClick={() => onUpdatePersonnelStatus?.(p.id, 'suspended')}
                    className="px-2.5 py-1.5 rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300 font-semibold hover:bg-amber-50 dark:hover:bg-amber-950/30 cursor-pointer"
                  >
                    Suspend
                  </button>
                )}
                {p.affiliationStatus === 'suspended' && (
                  <button
                    type="button"
                    onClick={() => onUpdatePersonnelStatus?.(p.id, 'active')}
                    className="px-2.5 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 cursor-pointer"
                  >
                    Restore
                  </button>
                )}
                {p.affiliationStatus !== 'revoked' && (
                  <button
                    type="button"
                    onClick={() => onUpdatePersonnelStatus?.(p.id, 'revoked')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    <UserMinus className="w-3 h-3" />
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleInvite} className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <div className="font-semibold text-slate-900 dark:text-white">Invite Authorized Personnel</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Employee full name *" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
            <input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Official employee email *" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
            <input value={inviteMobile} onChange={(e) => setInviteMobile(e.target.value)} placeholder="Official mobile (+91...)" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
            <input value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Designation (e.g. Policy Officer)" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
            <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Department" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
            <input value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} placeholder="Employee / Rep ID" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Assigned personnel role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value as OrgPersonnelRecord['role'])} className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white">
              <option value="representative">Representative</option>
              <option value="publisher">Publisher</option>
              <option value="analyst">Analyst</option>
              <option value="report_viewer">Report Viewer</option>
            </select>
            <select aria-label="Permission level" value={invitePerm} onChange={(e) => setInvitePerm(e.target.value as OrgPersonnelRecord['permissionLevel'])} className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white">
              <option value="admin">Admin</option>
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button type="submit" className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 cursor-pointer">
              Invite Personnel
            </button>
            {formNotice && <span className="text-emerald-700 dark:text-emerald-400">{formNotice}</span>}
          </div>
        </form>
      </section>

      {/* Distribution Management Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Poll Distribution &amp; Commercial Links
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 text-left font-medium">Poll Title</th>
                <th className="py-2.5 text-left font-medium">Markets</th>
                <th className="py-2.5 text-left font-medium">Commercial Link</th>
                <th className="py-2.5 text-right font-medium">Votes</th>
                <th className="py-2.5 text-right font-medium">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {companyPolls.map((poll) => (
                <tr key={poll.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                  <td className="py-3 font-medium text-slate-900 dark:text-white">{poll.title}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-300">
                    {poll.isWorldwide
                      ? 'Worldwide'
                      : poll.distributionCountries.map((c) => getCountryByCode(c).code).join(', ')}
                  </td>
                  <td className="py-3 font-mono text-slate-600 dark:text-slate-300">
                    {poll.commercialLink ? `${poll.commercialLink.domain} (${poll.commercialLink.clicks} clicks)` : '—'}
                  </td>
                  <td className="py-3 text-right font-mono tabular-nums text-slate-900 dark:text-white">
                    {poll.totalVotes.toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenReport(poll)}
                      className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      PDF
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Invoices &amp; Payment History
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 text-left font-medium">Invoice</th>
                  <th className="py-2 text-left font-medium">Item</th>
                  <th className="py-2 text-left font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {transactions.map((txn) => (
                  <tr key={txn.id}>
                    <td className="py-2.5 font-mono text-slate-600 dark:text-slate-300">{txn.invoiceNumber}</td>
                    <td className="py-2.5 text-slate-900 dark:text-white max-w-[160px] truncate">{txn.referenceTitle}</td>
                    <td className="py-2.5 text-slate-600 dark:text-slate-300">{txn.status.replace('_', ' ')}</td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      ${txn.totalUsd.toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Legacy Team Access List ({teamMembers.length})
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {teamMembers.map((m) => (
              <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-slate-900 dark:text-white">{m.name}</p>
                  <p className="text-slate-500 dark:text-slate-400">{m.email}</p>
                </div>
                <span className="text-slate-600 dark:text-slate-300 capitalize">
                  {m.permission.replace('_', ' ')} · {m.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
