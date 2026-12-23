import React, { useState } from 'react';
import { ExternalLink, ShieldAlert } from 'lucide-react';
import type { AdCampaign, CtaLabel, UserProfile } from '../types';
import { validateExternalUrl } from '../utils/rules';

interface AdvertiserPortalViewProps {
  user: UserProfile;
  campaigns: AdCampaign[];
  onCreateCampaign: (campaign: AdCampaign) => void;
}

export const AdvertiserPortalView: React.FC<AdvertiserPortalViewProps> = ({
  user,
  campaigns,
  onCreateCampaign,
}) => {
  const [title, setTitle] = useState('');
  const [headline, setHeadline] = useState('');
  const [bodyCopy, setBodyCopy] = useState('');
  const [format, setFormat] = useState<AdCampaign['format']>('sponsored_post');
  const [destUrl, setDestUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState<CtaLabel>('Learn More');
  const [dailyBudget, setDailyBudget] = useState(50);
  const [totalBudget, setTotalBudget] = useState(500);
  const [isWorldwide, setIsWorldwide] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3 || headline.trim().length < 5) {
      setError('Enter a campaign title and headline.');
      return;
    }
    const urlCheck = validateExternalUrl(destUrl);
    if (!urlCheck.valid || !urlCheck.sanitizedUrl || !urlCheck.domain) {
      setError(urlCheck.error || 'Enter a valid HTTPS destination URL.');
      return;
    }
    if (dailyBudget <= 0 || totalBudget < dailyBudget) {
      setError('Total budget must be greater than or equal to the daily spend limit.');
      return;
    }

    onCreateCampaign({
      id: `ad-${Date.now()}`,
      advertiserId: user.uid,
      advertiserName: user.companyName || user.displayName,
      title: title.trim(),
      format,
      headline: headline.trim(),
      bodyCopy: bodyCopy.trim(),
      destinationUrl: urlCheck.sanitizedUrl,
      destinationDomain: urlCheck.domain,
      ctaLabel,
      targetCountries: [user.countryCode],
      isWorldwide,
      dailyBudgetUsd: dailyBudget,
      totalBudgetUsd: totalBudget,
      spentUsd: 0,
      impressions: 0,
      clicks: 0,
      status: 'pending_review',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
    });
    setTitle('');
    setHeadline('');
    setBodyCopy('');
    setDestUrl('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          Advertiser Campaign Portal
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Dedicated commercial workspace separated from individual accounts. Every placement carries clear Sponsored labeling.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 px-4 py-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Advertising policy: Purchased votes, vote-incentive schemes, misleading claims, sensitive personal targeting, and access to private voter records are strictly prohibited.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-3.5"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Create Campaign Draft
          </h2>
          <input
            type="text"
            aria-label="Campaign title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign title"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          />
          <select
            aria-label="Ad format"
            value={format}
            onChange={(e) => setFormat(e.target.value as AdCampaign['format'])}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          >
            <option value="sponsored_post">Sponsored Feed Post</option>
            <option value="sponsored_poll">Sponsored Poll</option>
            <option value="homepage_banner">Homepage Banner</option>
            <option value="category_banner">Category Banner</option>
          </select>
          <input
            type="text"
            aria-label="Ad headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="Transparent headline"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          />
          <textarea
            rows={2}
            aria-label="Ad body copy"
            value={bodyCopy}
            onChange={(e) => setBodyCopy(e.target.value)}
            placeholder="Campaign message..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          />
          <input
            type="url"
            aria-label="Destination URL"
            value={destUrl}
            onChange={(e) => setDestUrl(e.target.value)}
            placeholder="https://brand.example/landing"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          />
          <select
            aria-label="CTA label"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value as CtaLabel)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
          >
            <option value="Learn More">Learn More</option>
            <option value="Visit Website">Visit Website</option>
            <option value="Shop Now">Shop Now</option>
            <option value="View Product">View Product</option>
            <option value="Book Now">Book Now</option>
          </select>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <span>Daily limit ($)</span>
              <input
                type="number"
                min={10}
                value={dailyBudget}
                onChange={(e) => setDailyBudget(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white tabular-nums"
              />
            </label>
            <label className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
              <span>Total cap ($)</span>
              <input
                type="number"
                min={10}
                value={totalBudget}
                onChange={(e) => setTotalBudget(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white tabular-nums"
              />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={isWorldwide}
              onChange={(e) => setIsWorldwide(e.target.checked)}
            />
            Request Worldwide contextual targeting
          </label>
          {error && (
            <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
          >
            Submit for Review
          </button>
        </form>

        <section className="lg:col-span-3 space-y-4">
          {campaigns.map((ad) => (
            <article
              key={ad.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  <strong className="text-blue-700 dark:text-cyan-400">Sponsored</strong>
                  <span aria-hidden="true"> · </span>
                  {ad.advertiserName}
                  <span aria-hidden="true"> · </span>
                  {ad.format.replace('_', ' ')}
                </span>
                <span className="capitalize font-medium text-slate-700 dark:text-slate-200">
                  {ad.status.replace('_', ' ')}
                </span>
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  {ad.title}
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">{ad.headline}</p>
                {ad.bodyCopy && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{ad.bodyCopy}</p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  Spend ${ad.spentUsd.toFixed(0)} / ${ad.totalBudgetUsd} · {ad.impressions.toLocaleString()} impr · {ad.clicks} clicks
                </div>
                <a
                  href={ad.destinationUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-cyan-400 hover:underline"
                >
                  {ad.ctaLabel} ({ad.destinationDomain})
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
};
