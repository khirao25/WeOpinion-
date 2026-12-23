import React, { useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Share2, X } from 'lucide-react';
import type { Poll } from '../types';
import { buildShareMetadata, computePollEffectiveStatus } from '../utils/rules';
import { BrandMark } from './BrandMark';

interface SharePollModalProps {
  poll: Poll | null;
  onClose: () => void;
  onShareRecorded?: (pollId: string, channel: string) => void;
}

export const SharePollModal: React.FC<SharePollModalProps> = ({
  poll,
  onClose,
  onShareRecorded,
}) => {
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://weopinion.global';
  const shareMeta = useMemo(() => (poll ? buildShareMetadata(poll, origin) : null), [poll, origin]);

  if (!poll || !shareMeta) return null;

  const effectiveStatus = computePollEffectiveStatus(poll);
  const closesDate = new Date(poll.closesAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareMeta.shareUrl);
    } catch {
      // Clipboard may be restricted in sandboxed frames
    }
    setCopied(true);
    onShareRecorded?.(poll.id, 'copy_link');
    setTimeout(() => setCopied(false), 2000);
  };

  const platforms = [
    { id: 'whatsapp', label: 'WhatsApp', url: shareMeta.whatsapp, color: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
    { id: 'twitter', label: 'X / Twitter', url: shareMeta.twitter, color: 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white text-white' },
    { id: 'facebook', label: 'Facebook', url: shareMeta.facebook, color: 'bg-blue-600 hover:bg-blue-700 text-white' },
    { id: 'linkedin', label: 'LinkedIn', url: shareMeta.linkedin, color: 'bg-sky-700 hover:bg-sky-800 text-white' },
    { id: 'telegram', label: 'Telegram', url: shareMeta.telegram, color: 'bg-cyan-600 hover:bg-cyan-700 text-white' },
    { id: 'reddit', label: 'Reddit', url: shareMeta.reddit, color: 'bg-orange-600 hover:bg-orange-700 text-white' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-blue-900/60 bg-white dark:bg-[#0B1730] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Share2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
            Share Poll with Original Preview Card
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Dynamic OG SVG preview */}
          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-blue-900/60 bg-[#060E1F]">
            {!imgError ? (
              <img
                src={`/api/share/og-image/${encodeURIComponent(poll.id)}.svg`}
                alt={`WEOPINION share preview for ${poll.title}`}
                onError={() => setImgError(true)}
                className="w-full h-auto block"
              />
            ) : (
              <div className="p-6 text-white space-y-3">
                <BrandMark variant="horizontal" size={28} />
                <div className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
                  {poll.category} · {effectiveStatus === 'closed' ? 'Closed' : 'Live Poll'}
                </div>
                <div className="font-display text-xl font-extrabold">{poll.title}</div>
                <p className="text-sm text-slate-300">{poll.question}</p>
                <div className="text-xs text-slate-400">
                  {poll.totalVotes.toLocaleString('en-US')} votes · Closes {closesDate}
                </div>
              </div>
            )}
          </div>

          {/* Share URL copy box */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              readOnly
              value={shareMeta.shareUrl}
              aria-label="Shareable poll link"
              className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] px-3 py-2 text-xs font-mono text-slate-700 dark:text-slate-200"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 dark:bg-cyan-500 dark:hover:bg-cyan-400 dark:text-[#060E1F] px-4 py-2 text-xs font-semibold text-white transition"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied Link' : 'Copy Link'}
            </button>
          </div>

          {/* Platform buttons */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {platforms.map((p) => (
              <a
                key={p.id}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShareRecorded?.(poll.id, p.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${p.color}`}
              >
                {p.label}
                <ExternalLink className="h-3 w-3 opacity-80" />
              </a>
            ))}
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            Shared links open a WEOPINION OpenGraph preview card pointing directly to this poll. Visitors can view permitted public results, while voting requires sign-in, verified email, and matching geographic eligibility. Downloadable PDF reports remain restricted to the creator and authorized analysts.
          </p>
        </div>
      </div>
    </div>
  );
};
