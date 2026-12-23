import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowLeft, Download, Lock, Sparkles } from 'lucide-react';
import type { PdfReportScope, PlatformConfig, Poll, TeamMember, UserProfile } from '../types';
import { getCountryByCode } from '../data/countries';
import { getLocationDisplayLabel } from '../data/geography';
import {
  applyCombinedPrivacyThreshold,
  applyGeoPrivacyThreshold,
  canDownloadPollReport,
  computePollResults,
  filterAggregateDemographicRows,
  filterCityStats,
  filterStateStats,
  getPollGeoTarget,
} from '../utils/rules';
import { generateWeOpinionPdfReport } from '../lib/pdfReport';

interface AnalyticsReportViewProps {
  poll: Poll;
  config: PlatformConfig;
  user?: UserProfile | null;
  teamMembers?: TeamMember[];
  onBack: () => void;
  onSaveAiInsight: (pollId: string, summary: string) => void;
}

const CHART_COLORS = ['#1D4ED8', '#06B6D4', '#3B82F6', '#0EA5E9', '#64748B', '#334155'];

export const AnalyticsReportView: React.FC<AnalyticsReportViewProps> = ({
  poll,
  config,
  user = null,
  teamMembers = [],
  onBack,
  onSaveAiInsight,
}) => {
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [scope, setScope] = useState<PdfReportScope>('complete');
  const [lastFileName, setLastFileName] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const reportAccess = canDownloadPollReport(user, poll, teamMembers);
  const minFloor = config.privacyThresholdMinVotes;
  const multiplier = config.crossSegmentPrivacyMultiplier ?? 2;

  const results = computePollResults(poll);
  const geo = applyGeoPrivacyThreshold(poll.geoStats, minFloor);
  const states = filterStateStats(poll.stateStats, minFloor);
  const cities = filterCityStats(poll.cityStats, minFloor);
  const ages = filterAggregateDemographicRows(poll.ageStats, minFloor);
  const genders = filterAggregateDemographicRows(poll.genderStats, minFloor);
  const combined = applyCombinedPrivacyThreshold(poll.combinedStats ?? [], minFloor, multiplier);
  const geoTarget = getPollGeoTarget(poll);

  const disclosedCount = poll.demographicDisclosedCount ?? 0;
  const undisclosedCount =
    poll.demographicUndisclosedCount ?? Math.max(0, results.totalVotes - disclosedCount);

  const handleDownloadPdf = () => {
    if (!reportAccess.allowed) return;
    const fileName = generateWeOpinionPdfReport({
      poll,
      orientation,
      scope,
      minGeoThreshold: minFloor,
      crossSegmentMultiplier: multiplier,
    });
    setLastFileName(fileName);
  };

  const handleGenerateAiInsight = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/opinion-intelligence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: poll.title,
          question: poll.question,
          totalVotes: results.totalVotes,
          views: poll.views,
          likes: poll.likes,
          options: results.rows.map((r) => ({ label: r.label, votes: r.votes })),
          geoStats: geo.visible,
          comments: poll.comments.map((c) => c.text),
        }),
      });
      const body = await resp.json();
      if (!resp.ok || !body.result) {
        setAiError(body.error || 'Could not generate AI opinion intelligence.');
        return;
      }
      const r = body.result;
      const formatted = [
        `Executive Summary: ${r.executiveSummary}`,
        `Option Comparison: ${r.optionComparison}`,
        `Comment Sentiment: ${r.commentSentiment}`,
        `Geographic Observation: ${r.geographicObservation}`,
        `Methodology Note: ${r.methodologyNote}`,
      ].join('\n\n');
      onSaveAiInsight(poll.id, formatted);
    } catch {
      setAiError('Network error calling AI Opinion Intelligence.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Feed
          </button>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {poll.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {poll.question}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Restricted Audience: <strong className="text-slate-800 dark:text-slate-200">{getLocationDisplayLabel(geoTarget)}</strong>
            <span aria-hidden="true"> · </span>
            Aggregate-only privacy protections active
          </p>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Verified Votes', value: results.totalVotes.toLocaleString(), note: 'Authoritative count' },
          { label: 'Poll Views', value: poll.views.toLocaleString(), note: 'Discovery impressions' },
          { label: 'Likes & Shares', value: (poll.likes + poll.shares).toLocaleString(), note: 'Social engagement' },
          { label: 'Leading Share', value: results.leadingOption ? `${results.leadingOption.percentage}%` : '0%', note: results.leadingOption?.label || 'No votes yet' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-4 space-y-1"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{kpi.label}</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {kpi.value}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{kpi.note}</p>
          </div>
        ))}
      </div>

      {/* Primary Votes Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Votes by Option
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={results.rows} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis dataKey="label" type="category" width={130} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="votes" radius={[0, 6, 6, 0]}>
                  {results.rows.map((entry, idx) => (
                    <Cell key={entry.id} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Percentage Distribution
          </h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={results.rows}
                  dataKey="votes"
                  nameKey="label"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                >
                  {results.rows.map((entry, idx) => (
                    <Cell key={entry.id} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {results.rows.map((entry, idx) => (
              <div key={entry.id} className="flex items-center justify-between gap-2 min-w-0">
                <span className="inline-flex items-center gap-2 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  />
                  <span className="truncate text-slate-600 dark:text-slate-300">{entry.label}</span>
                </span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                  {entry.percentage}%
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Voting Trend & Hierarchical Geography */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Daily Voting Trend
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={poll.trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip />
                <Area type="monotone" dataKey="votes" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Country, State & City Breakdown
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Floor: {minFloor} votes
            </span>
          </div>

          <div className="space-y-4">
            {geo.visible.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-1.5 text-left font-medium">Country</th>
                      <th className="py-1.5 text-right font-medium">Votes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {geo.visible.map((row) => {
                      const info = getCountryByCode(row.countryCode);
                      return (
                        <tr key={row.countryCode}>
                          <td className="py-2 text-slate-800 dark:text-slate-200">
                            {info.flag} {info.name}
                          </td>
                          <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            {row.votes.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {states.visible.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-1.5 text-left font-medium">State / Province</th>
                      <th className="py-1.5 text-left font-medium">Country</th>
                      <th className="py-1.5 text-right font-medium">Votes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {states.visible.map((s) => (
                      <tr key={`${s.countryCode}-${s.stateName}`}>
                        <td className="py-2 text-slate-800 dark:text-slate-200">{s.stateName}</td>
                        <td className="py-2 font-mono text-slate-500">{s.countryCode}</td>
                        <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {s.votes.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {cities.visible.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <th className="py-1.5 text-left font-medium">City</th>
                      <th className="py-1.5 text-left font-medium">State</th>
                      <th className="py-1.5 text-right font-medium">Votes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {cities.visible.map((c) => (
                      <tr key={`${c.countryCode}-${c.stateName}-${c.cityName}`}>
                        <td className="py-2 text-slate-800 dark:text-slate-200">{c.cityName}</td>
                        <td className="py-2 text-slate-500">{c.stateName}</td>
                        <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                          {c.votes.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {(geo.suppressedCount > 0 || states.suppressedCount > 0 || cities.suppressedCount > 0) && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Small geographic bucket(s) suppressed under the {minFloor}-vote privacy floor (
                {geo.suppressedVotes + states.suppressedVotes + cities.suppressedVotes} vote(s) withheld).
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Voluntary Aggregate Demographic Insights */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Voluntary Demographic Analytics (Aggregate Only)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Self-selected, consent-gated groups only. Never inferred and never exposed per voter.
            </p>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
            Disclosed: <strong>{disclosedCount.toLocaleString()}</strong> · Undisclosed:{' '}
            <strong>{undisclosedCount.toLocaleString()}</strong>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Age-Group Participation (Floor: {minFloor})
            </h3>
            {ages.visible.length === 0 ? (
              <p className="text-xs text-slate-500">No age-group buckets exceed the privacy floor yet.</p>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ages.visible}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.2} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip />
                    <Bar dataKey="votes" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {ages.suppressedCount > 0 && (
              <p className="text-[11px] text-slate-500">
                {ages.suppressedCount} age bucket(s) ({ages.suppressedVotes} votes) suppressed.
              </p>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Gender Breakdown (Incl. Prefer Not to Say)
            </h3>
            {genders.visible.length === 0 ? (
              <p className="text-xs text-slate-500">No gender buckets exceed the privacy floor yet.</p>
            ) : (
              <>
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={genders.visible}
                        dataKey="votes"
                        nameKey="label"
                        innerRadius={42}
                        outerRadius={70}
                        paddingAngle={2}
                      >
                        {genders.visible.map((g, idx) => (
                          <Cell key={g.label} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  {genders.visible.map((g, idx) => (
                    <div key={g.label} className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 truncate text-slate-600 dark:text-slate-300">
                        <span
                          className="w-2.5 h-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                        />
                        <span className="truncate">{g.label}</span>
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {g.votes.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
            {genders.suppressedCount > 0 && (
              <p className="text-[11px] text-slate-500">
                {genders.suppressedCount} gender bucket(s) ({genders.suppressedVotes} votes) suppressed.
              </p>
            )}
          </div>
        </div>

        {/* Combined Cross-Segment Matrix with stronger privacy floor */}
        {(poll.combinedStats ?? []).length > 0 && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Combined City × Age × Gender Cross-Segment Matrix
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Stronger anonymity floor: {combined.effectiveThreshold} votes ({multiplier}× base)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 text-left font-medium">Location</th>
                    <th className="py-2 text-left font-medium">Age Group</th>
                    <th className="py-2 text-left font-medium">Gender</th>
                    <th className="py-2 text-left font-medium">Leading Option</th>
                    <th className="py-2 text-right font-medium">Votes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {combined.visible.map((row, i) => (
                    <tr key={`${row.cityName}-${row.ageGroup}-${row.gender}-${i}`}>
                      <td className="py-2 text-slate-800 dark:text-slate-200">
                        {row.cityName}, {row.stateName}
                      </td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{row.ageGroup}</td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{row.gender}</td>
                      <td className="py-2 text-slate-600 dark:text-slate-300">{row.leadingOption}</td>
                      <td className="py-2 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                        {row.votes.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {combined.suppressedCount > 0 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {combined.suppressedCount} small cross-segment(s) totaling {combined.suppressedVotes} vote(s) suppressed under the stronger {combined.effectiveThreshold}-vote threshold.
              </p>
            )}
          </div>
        )}
      </section>

      {/* PDF Download Center (Strictly Restricted to Creator / Authorized Team / Admin) */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              {!reportAccess.allowed && <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
              Poll Reports &amp; Downloads (PDF)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {reportAccess.allowed
                ? 'Branded A4 report with targeting rules, State/City tables, Age/Gender charts, cross-segment matrix, and privacy disclosures.'
                : reportAccess.reason}
            </p>
          </div>
          {reportAccess.allowed && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              Download PDF Report
            </button>
          )}
        </div>

        {reportAccess.allowed ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="pdf-scope" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Report Section
                </label>
                <select
                  id="pdf-scope"
                  value={scope}
                  onChange={(e) => setScope(e.target.value as PdfReportScope)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                >
                  <option value="complete">Complete Research Report</option>
                  <option value="executive">Executive Summary</option>
                  <option value="geographic">Geographic Analysis (Country/State/City)</option>
                  <option value="demographic">Demographic &amp; Cross-Segment Report</option>
                  <option value="results">Voting Results Only</option>
                  <option value="engagement">Engagement Summary</option>
                  <option value="ai_insights">AI Insights &amp; Methodology</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="pdf-orientation" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  A4 Page Layout
                </label>
                <select
                  id="pdf-orientation"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value as 'portrait' | 'landscape')}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                >
                  <option value="portrait">A4 Portrait</option>
                  <option value="landscape">A4 Landscape</option>
                </select>
              </div>
            </div>

            {lastFileName && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">
                Downloaded branded PDF: <span className="font-mono">{lastFileName}</span>
              </p>
            )}
          </>
        ) : (
          <div className="rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-xs text-amber-900 dark:text-amber-200">
            As an ordinary viewer or visitor, you may view live public summary results, vote (when eligible), like, comment, and share. Full downloadable PDF reports and raw demographic exports are locked to the poll creator, authorized team analysts, and platform administrators.
          </div>
        )}
      </section>

      {/* AI Opinion Intelligence */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              AI Opinion Intelligence
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Powered by Gemini on WEOPINION backend. Never fabricates figures; includes non-representativeness notice.
            </p>
          </div>
          <button
            type="button"
            disabled={aiLoading}
            onClick={handleGenerateAiInsight}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-cyan-800 bg-blue-50 dark:bg-cyan-950/30 text-blue-700 dark:text-cyan-300 hover:bg-blue-100 dark:hover:bg-cyan-950/50 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            {aiLoading ? 'Analyzing...' : 'Generate AI Summary'}
          </button>
        </div>

        {aiError && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {aiError}
          </p>
        )}

        {poll.aiInsightSummary ? (
          <div className="rounded-lg bg-slate-50 dark:bg-[#060E1F] p-4 text-sm text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
            {poll.aiInsightSummary}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click "Generate AI Summary" to synthesize verified votes separately from engagement signals.
          </p>
        )}
      </section>
    </div>
  );
};
