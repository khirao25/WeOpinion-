import React from 'react';
import {
  ArrowLeft,
  Calendar,
  Globe2,
  Lock,
  Users,
  Vote,
} from 'lucide-react';
import type { Poll, UserProfile } from '../types';
import {
  computePollEffectiveStatus,
  computePollResults,
  getPollGeoTarget,
  isUserInGeoTarget,
} from '../utils/rules';
import { getCountryByCode } from '../data/countries';
import { BrandMark } from './BrandMark';
import { VerificationBadge } from './VerificationBadge';

interface SharedPollLandingProps {
  poll: Poll;
  user: UserProfile | null;
  onBackToFeed: () => void;
  onVoteNow: () => void;
  onOpenShare: () => void;
}

export const SharedPollLanding: React.FC<SharedPollLandingProps> = ({
  poll,
  user,
  onBackToFeed,
  onVoteNow,
  onOpenShare,
}) => {
  const effectiveStatus = computePollEffectiveStatus(poll);
  const { totalVotes, rows } = computePollResults(poll);
  const geoTarget = getPollGeoTarget(poll);
  const geoCheck = user
    ? isUserInGeoTarget(
        { countryCode: user.countryCode, stateProvince: user.stateProvince, city: user.city },
        geoTarget
      )
    : null;

  const targetSummary = geoTarget.isWorldwide
    ? 'Worldwide'
    : [
        geoTarget.countries.map((c) => getCountryByCode(c).name).join(', '),
        geoTarget.states.length ? geoTarget.states.join(', ') : '',
        geoTarget.cities.length ? geoTarget.cities.join(', ') : '',
      ]
        .filter(Boolean)
        .join(' → ');

  const closesFormatted = new Date(poll.closesAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to WEOPINION Feed
        </button>
        <button
          type="button"
          onClick={onOpenShare}
          className="text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
        >
          Share Preview Card
        </button>
      </div>

      <article className="rounded-2xl border border-slate-200 dark:border-blue-900/60 bg-white dark:bg-[#0B1730] overflow-hidden shadow-lg">
        <div className="bg-gradient-to-r from-[#060E1F] via-[#0B1E42] to-[#0F2A5E] px-6 py-5 text-white flex flex-wrap items-center justify-between gap-4">
          <BrandMark variant="horizontal" size={32} />
          <div className="text-right text-xs">
            <div className="font-bold tracking-wider uppercase text-cyan-300">
              {effectiveStatus === 'closed' ? 'Poll Closed' : 'Live Shared Poll'}
            </div>
            <div className="text-slate-300 mt-0.5 flex items-center gap-1 justify-end">
              <Calendar className="h-3.5 w-3.5" />
              Closes {closesFormatted}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-semibold text-blue-600 dark:text-cyan-400">{poll.category}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Globe2 className="h-3.5 w-3.5" />
              {targetSummary}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1.5">
              By <strong className="text-slate-900 dark:text-white">{poll.creatorName}</strong>
              {poll.creatorVerified && (
                <VerificationBadge
                  role={poll.creatorRole}
                  orgCategoryGroup={poll.creatorOrgCategoryGroup}
                  orgSubType={poll.creatorOrgSubType}
                  verificationStatus="verified"
                  mode="compact"
                />
              )}
            </span>
          </div>

          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {poll.title}
            </h1>
            <p className="mt-2 text-base text-slate-700 dark:text-slate-200">{poll.question}</p>
            {poll.description && (
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{poll.description}</p>
            )}
          </div>

          {/* Public summary results */}
          <div className="space-y-2.5">
            {rows.map((opt) => (
              <div
                key={opt.id}
                className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] overflow-hidden px-4 py-3"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-blue-500/12 dark:bg-cyan-400/15 transition-all"
                  style={{ width: `${opt.percentage}%` }}
                />
                <div className="relative flex items-center justify-between gap-3 text-sm">
                  <span className="font-medium text-slate-900 dark:text-white">{opt.label}</span>
                  <span className="font-mono text-xs font-semibold text-blue-700 dark:text-cyan-300 tabular-nums">
                    {opt.percentage.toFixed(1)}% ({opt.votes.toLocaleString('en-US')})
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Users className="h-3.5 w-3.5" />
              {totalVotes.toLocaleString('en-US')} total votes · {poll.views.toLocaleString('en-US')} views
            </span>
            <span className="inline-flex items-center gap-1">
              <Lock className="h-3.5 w-3.5" />
              Public summary only (PDF reports restricted to creator)
            </span>
          </div>

          {effectiveStatus === 'closed' ? (
            <div className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
              This poll has closed and no longer accepts new votes. Historical results remain available above.
            </div>
          ) : geoCheck && !geoCheck.allowed ? (
            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
              {geoCheck.reason}
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onVoteNow}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 dark:text-[#060E1F] px-5 py-3 text-sm font-bold text-white transition"
              >
                <Vote className="h-4 w-4" />
                {user ? 'Go Vote in Feed' : 'Vote Now — Sign In to Participate'}
              </button>
              <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
                Note: Signing in with Google or social auth alone does not bypass email verification, one-person-one-vote checks, or geographic targeting eligibility.
              </p>
            </div>
          )}
        </div>
      </article>
    </div>
  );
};
