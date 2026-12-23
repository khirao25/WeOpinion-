import React, { useState } from 'react';
import {
  BarChart3,
  Bookmark,
  Check,
  ExternalLink,
  Flag,
  Globe2,
  Heart,
  Languages,
  MessageSquare,
  Share2,
} from 'lucide-react';
import type { EmergencyControls, Poll, TeamMember, UserProfile } from '../types';
import { getLocationDisplayLabel } from '../data/geography';
import { getLanguageInfo } from '../data/languages';
import {
  canDownloadPollReport,
  computePollEffectiveStatus,
  computePollResults,
  getPollGeoTarget,
  validateVoteEligibility,
} from '../utils/rules';
import { VerificationBadge } from './VerificationBadge';

interface PollCardProps {
  poll: Poll;
  user: UserProfile | null;
  teamMembers?: TeamMember[];
  activeLanguage?: string;
  emergencyControls?: EmergencyControls;
  selectedOptionId?: string;
  isLiked: boolean;
  isSaved: boolean;
  onVote: (pollId: string, optionId: string) => void;
  onLike: (pollId: string) => void;
  onSave: (pollId: string) => void;
  onShare: (poll: Poll) => void;
  onComment: (pollId: string, text: string) => void;
  onReport: (poll: Poll) => void;
  onOpenReport: (poll: Poll) => void;
  onCommercialClick: (pollId: string) => void;
}

export const PollCard: React.FC<PollCardProps> = ({
  poll,
  user,
  teamMembers = [],
  activeLanguage = 'en',
  emergencyControls,
  selectedOptionId,
  isLiked,
  isSaved,
  onVote,
  onLike,
  onSave,
  onShare,
  onComment,
  onReport,
  onOpenReport,
  onCommercialClick,
}) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [voteNotice, setVoteNotice] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translated, setTranslated] = useState<{
    langCode: string;
    title: string;
    question: string;
    description: string;
    options: Array<{ id: string; label: string }>;
  } | null>(null);
  const [showTranslated, setShowTranslated] = useState(false);
  const [translateNotice, setTranslateNotice] = useState<string | null>(null);

  const results = computePollResults(poll);
  const hasVoted = Boolean(selectedOptionId);
  const effectiveStatus = computePollEffectiveStatus(poll);
  const isClosed = effectiveStatus === 'closed';
  const reportAccess = canDownloadPollReport(user, poll, teamMembers);
  const targetLang = getLanguageInfo(activeLanguage);

  const handleToggleTranslate = async () => {
    setTranslateNotice(null);
    if (showTranslated && translated) {
      setShowTranslated(false);
      return;
    }
    if (translated && translated.langCode === targetLang.code) {
      setShowTranslated(true);
      return;
    }
    setTranslating(true);
    try {
      const resp = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: poll.title,
          question: poll.question,
          description: poll.description,
          options: poll.options.map((o) => ({ id: o.id, label: o.label })),
          targetLanguageName: targetLang.name,
          targetLangCode: targetLang.code,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.result) {
        setTranslateNotice(data.error || 'AI translation unavailable.');
        return;
      }
      setTranslated({ langCode: targetLang.code, ...data.result });
      setShowTranslated(true);
    } catch {
      setTranslateNotice('Could not reach translation service.');
    } finally {
      setTranslating(false);
    }
  };

  const displayTitle = showTranslated && translated ? translated.title : poll.title;
  const displayQuestion = showTranslated && translated ? translated.question : poll.question;
  const displayDescription = showTranslated && translated ? translated.description : poll.description;
  const optionLabelMap = new Map(
    (showTranslated && translated ? translated.options : []).map((o) => [o.id, o.label])
  );

  const audienceLabel = getLocationDisplayLabel(getPollGeoTarget(poll));

  const handleOptionSelect = (optionId: string) => {
    setVoteNotice(null);
    if (hasVoted && !poll.allowVoteChange) {
      setVoteNotice('Vote changes are disabled for this poll.');
      return;
    }
    const eligibility = validateVoteEligibility(user, poll, optionId, emergencyControls);
    if (!eligibility.eligible) {
      setVoteNotice(eligibility.reason || 'You are not eligible to vote in this poll.');
      return;
    }
    onVote(poll.id, optionId);
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;
    onComment(poll.id, trimmed);
    setCommentText('');
  };

  return (
    <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-5 sm:p-6 space-y-4 transition-colors">
      {/* Unboxed zero-pill metadata header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
            {poll.creatorName}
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
          <span aria-hidden="true">·</span>
          <span>{poll.category}</span>
          {poll.isSponsored && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-blue-700 dark:text-cyan-400">Sponsored</span>
            </>
          )}
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          {poll.isWorldwide && <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />}
          <span>{audienceLabel}</span>
        </div>
      </div>

      {/* Title & Question */}
      <div className="space-y-1.5">
        <h3 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white leading-snug">
          {displayTitle}
        </h3>
        <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed">
          {displayQuestion}
        </p>
        {displayDescription && (
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {displayDescription}
          </p>
        )}
        {showTranslated && (
          <p className="text-[11px] text-blue-600 dark:text-cyan-400">
            Showing AI-assisted translation ({targetLang.nativeName}) · Original preserved
          </p>
        )}
        {(poll.disclosureLabel || poll.complianceDisclaimer) && (
          <p className="text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-lg px-2.5 py-1.5">
            {poll.disclosureLabel || poll.complianceDisclaimer}
          </p>
        )}
        {translateNotice && (
          <p className="text-[11px] text-amber-700 dark:text-amber-400">{translateNotice}</p>
        )}
      </div>

      {/* Optional poll image with styled fallback */}
      {poll.imageUrl && (
        <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#060E1F]">
          <img
            src={poll.imageUrl}
            alt={poll.imageAlt || poll.title}
            referrerPolicy="no-referrer"
            className="w-full h-52 object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        </div>
      )}

      {/* Voting options & live percentages */}
      <div className="space-y-2.5" role="group" aria-label={`Voting options for ${poll.title}`}>
        {results.rows.map((opt) => {
          const isMine = selectedOptionId === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleOptionSelect(opt.id)}
              className={`relative w-full text-left overflow-hidden rounded-lg border px-4 py-3 transition-colors cursor-pointer ${
                isMine
                  ? 'border-blue-600 dark:border-cyan-400'
                  : 'border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-cyan-600'
              }`}
            >
              {/* Animated percentage bar */}
              {(hasVoted || isClosed) && (
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 transition-transform duration-300 origin-left ${
                    isMine
                      ? 'bg-blue-600/15 dark:bg-cyan-500/20'
                      : opt.isLeading
                      ? 'bg-blue-500/10 dark:bg-blue-500/15'
                      : 'bg-slate-200/60 dark:bg-slate-800/70'
                  }`}
                  style={{ width: `${opt.percentage}%` }}
                />
              )}
              <div className="relative flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  {isMine && (
                    <Check
                      className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0"
                      aria-label="Your vote"
                    />
                  )}
                  <span>{optionLabelMap.get(opt.id) || opt.label}</span>
                </span>
                {(hasVoted || isClosed) && (
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-200 shrink-0">
                    {opt.percentage}% ({opt.votes.toLocaleString()})
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {voteNotice && (
        <p role="alert" className="text-xs text-amber-700 dark:text-amber-400">
          {voteNotice}
        </p>
      )}

      {/* Commercial Website / Purchase CTA Buttons */}
      {poll.commercialLink && (
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060E1F] px-4 py-3">
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Official link · <span className="font-mono text-slate-800 dark:text-slate-200">{poll.commercialLink.domain}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={poll.commercialLink.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              onClick={() => onCommercialClick(poll.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {poll.commercialLink.label}
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            {poll.commercialLink.secondaryUrl && poll.commercialLink.secondaryLabel && (
              <a
                href={poll.commercialLink.secondaryUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                onClick={() => onCommercialClick(poll.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                {poll.commercialLink.secondaryLabel}
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Meta summary separating verified votes from engagement */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
        <div className="tabular-nums">
          <strong className="text-slate-800 dark:text-slate-200">
            {results.totalVotes.toLocaleString()}
          </strong>{' '}
          verified votes
          <span aria-hidden="true"> · </span>
          {poll.views.toLocaleString()} views
          <span aria-hidden="true"> · </span>
          {isClosed ? 'Closed' : `Closes ${new Date(poll.closesAt).toLocaleDateString()}`}
          {poll.anonymousVoting && (
            <>
              <span aria-hidden="true"> · </span>
              <span>Anonymous</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-3">
          {targetLang.code !== (poll.originalLanguage || 'en') && (
            <button
              type="button"
              disabled={translating}
              onClick={handleToggleTranslate}
              className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-cyan-400 cursor-pointer disabled:opacity-50"
            >
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              {translating ? 'Translating…' : showTranslated ? 'Original' : targetLang.nativeName}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenReport(poll)}
            className="inline-flex items-center gap-1.5 font-medium text-blue-700 dark:text-cyan-400 hover:underline cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            {reportAccess.allowed ? 'Analytics & PDF' : 'Public Results'}
          </button>
        </div>
      </div>

      {/* Action footer */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onLike(poll.id)}
            aria-label={`Like poll ${poll.title}`}
            className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer ${
              isLiked
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} aria-hidden="true" />
            <span className="tabular-nums">{poll.likes}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            aria-label={`Comments for ${poll.title}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">{poll.comments.length}</span>
          </button>
          <button
            type="button"
            onClick={() => onShare(poll)}
            aria-label={`Share poll ${poll.title}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">{poll.shares}</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onSave(poll.id)}
            aria-label={isSaved ? `Remove saved poll ${poll.title}` : `Save poll ${poll.title}`}
            className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
              isSaved
                ? 'text-blue-600 dark:text-cyan-400'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onReport(poll)}
            aria-label={`Report poll ${poll.title}`}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Expandable Comments */}
      {showComments && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
          {poll.comments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No comments yet. Share a balanced perspective below.
            </p>
          ) : (
            <div className="space-y-2.5">
              {poll.comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg bg-slate-50 dark:bg-[#060E1F] px-3.5 py-2.5 text-xs space-y-1"
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1">
                      {c.authorName}
                      {c.authorVerified && (
                        <VerificationBadge
                          role={c.authorRole}
                          verificationStatus="verified"
                          mode="icon_only"
                        />
                      )}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-relaxed">{c.text}</p>
                </div>
              ))}
            </div>
          )}

          {poll.commentsEnabled ? (
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input
                type="text"
                aria-label="Add a comment"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a constructive comment..."
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Post
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500">Comments are disabled on this poll.</p>
          )}
        </div>
      )}
    </article>
  );
};
