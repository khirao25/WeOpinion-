import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Plus, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import type {
  CtaLabel,
  GeoTarget,
  IndividualPlanId,
  ModerationAppeal,
  PlatformConfig,
  Poll,
  TransactionRecord,
  UserProfile,
} from '../types';
import { POLL_CATEGORIES } from '../data/countries';
import { GLOBAL_CATEGORIES } from '../data/categories';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { getLocationDisplayLabel } from '../data/geography';
import {
  calculateCompanyPollQuote,
  detectCommercialContent,
  evaluateDistributionPermission,
  POLL_ALLOWED_DURATIONS,
  validateExternalUrl,
  validatePollDuration,
} from '../utils/rules';
import { GeoTargetingSelector } from './GeoTargetingSelector';
import { PollImageStudio } from './PollImageStudio';

export interface PollDraftPrefill {
  title?: string;
  question?: string;
  description?: string;
  category?: string;
  hashtags?: string[];
  options?: string[];
}

interface CreatePollViewProps {
  user: UserProfile;
  config: PlatformConfig;
  prefill?: PollDraftPrefill | null;
  onClearPrefill: () => void;
  onPublishPoll: (poll: Poll, transaction?: TransactionRecord) => void;
  onRequestUpgrade: (plan?: IndividualPlanId) => void;
  onOpenAiStudio: () => void;
  onSubmitModerationAppeal?: (appeal: Omit<ModerationAppeal, 'id' | 'createdAt' | 'status'>) => void;
}

const CTA_LABELS: CtaLabel[] = [
  'Visit Website',
  'Buy Now',
  'Shop Now',
  'Learn More',
  'Book Now',
  'View Product',
  'Explore Offer',
];

export const CreatePollView: React.FC<CreatePollViewProps> = ({
  user,
  config,
  prefill,
  onClearPrefill,
  onPublishPoll,
  onRequestUpgrade,
  onOpenAiStudio,
  onSubmitModerationAppeal,
}) => {
  const [title, setTitle] = useState('');
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(POLL_CATEGORIES[0]);
  const [subcategory, setSubcategory] = useState('');
  const [originalLanguage, setOriginalLanguage] = useState('en');
  const [aiCatLoading, setAiCatLoading] = useState(false);
  const [aiBiasNote, setAiBiasNote] = useState<string | null>(null);
  const [hashtags, setHashtags] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [durationDays, setDurationDays] = useState<number>(7);
  const [anonymousVoting, setAnonymousVoting] = useState(true);
  const [allowVoteChange, setAllowVoteChange] = useState(true);
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [modLoading, setModLoading] = useState(false);
  const [modResult, setModResult] = useState<{
    riskLevel: 'low' | 'medium' | 'high' | 'uncertain';
    decision: 'auto_approve' | 'hold_human_review' | 'block_with_appeal';
    allowAppeal: boolean;
    reason: string;
    flaggedCategories: string[];
    imageAnalyzed?: boolean;
  } | null>(null);
  const [appealExplanation, setAppealExplanation] = useState('');
  const [appealSubmitted, setAppealSubmitted] = useState(false);

  const selectedCategoryObj = GLOBAL_CATEGORIES.find((c) => c.name === category);
  const allowedDurations = config.allowedPollDurations?.length
    ? config.allowedPollDurations
    : POLL_ALLOWED_DURATIONS;

  const handleSuggestCategory = async () => {
    if (title.trim().length < 3) return;
    setAiCatLoading(true);
    setAiBiasNote(null);
    try {
      const resp = await fetch('/api/ai/category-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), question: question.trim() }),
      });
      const body = await resp.json();
      if (resp.ok && body.result) {
        if (body.result.category && GLOBAL_CATEGORIES.some((c) => c.name === body.result.category)) {
          setCategory(body.result.category);
        }
        if (Array.isArray(body.result.hashtags) && body.result.hashtags.length > 0) {
          setHashtags(body.result.hashtags.join(', '));
        }
        if (body.result.biasWarning) setAiBiasNote(body.result.biasWarning);
      }
    } catch {
      // Optional assistant helper
    } finally {
      setAiCatLoading(false);
    }
  };

  const [geoTarget, setGeoTarget] = useState<GeoTarget>({
    countries: [user.countryCode],
    states: [],
    cities: [],
    isWorldwide: false,
  });

  // Commercial add-ons and links (Company / Brand / Advertiser only)
  const [companyUrl, setCompanyUrl] = useState('');
  const [companyCta, setCompanyCta] = useState<CtaLabel>('Visit Website');
  const [promoCode, setPromoCode] = useState('');
  const [includeFeatured, setIncludeFeatured] = useState(false);
  const [includeAdvancedAnalytics, setIncludeAdvancedAnalytics] = useState(false);
  const [includeAiReport, setIncludeAiReport] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setGeoTarget({
      countries: [user.countryCode],
      states: [],
      cities: [],
      isWorldwide: false,
    });
  }, [user.countryCode, user.role]);

  useEffect(() => {
    if (prefill) {
      if (prefill.title) setTitle(prefill.title);
      if (prefill.question) setQuestion(prefill.question);
      if (prefill.description) setDescription(prefill.description);
      if (prefill.category && POLL_CATEGORIES.includes(prefill.category)) {
        setCategory(prefill.category);
      }
      if (prefill.hashtags?.length) setHashtags(prefill.hashtags.join(', '));
      if (prefill.options && prefill.options.length >= 2) {
        setOptions(prefill.options.slice(0, 10));
      }
      onClearPrefill();
    }
  }, [prefill, onClearPrefill]);

  const isIndividual = user.role === 'individual';
  const isBusiness =
    user.role === 'company' || user.role === 'brand' || user.role === 'advertiser';

  const emergencyBlocked =
    config.emergencyControls.disablePollPublishing ||
    (isBusiness && config.emergencyControls.pauseCompanyPublishing);

  const commercialCheck = isIndividual
    ? detectCommercialContent({
        title,
        question,
        description,
        hasCommercialLink: Boolean(companyUrl.trim()),
        commercialUrl: companyUrl,
      })
    : { flagged: false, reasons: [] };

  const permCheck = evaluateDistributionPermission({
    role: user.role,
    planId: user.planTier,
    registeredCountry: user.countryCode,
    registeredState: user.stateProvince,
    registeredCity: user.city,
    selectedCountries: geoTarget.countries,
    selectedStates: geoTarget.states,
    selectedCities: geoTarget.cities,
    isWorldwide: geoTarget.isWorldwide,
    pollCredits: user.pollCredits,
    config,
  });

  const quote = calculateCompanyPollQuote(
    {
      role: user.role,
      billingCountryCode: user.countryCode,
      selectedCountries: geoTarget.countries,
      selectedStates: geoTarget.states,
      selectedCities: geoTarget.cities,
      isWorldwide: geoTarget.isWorldwide,
      durationDays,
      includeFeatured,
      includeAdvancedAnalytics,
      includeAiReport,
      promoCode,
    },
    config
  );

  const updateOption = (idx: number, val: string) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? val : o)));
  };

  const addOption = () => {
    if (options.length < 10) setOptions((prev) => [...prev, '']);
  };

  const removeOption = (idx: number) => {
    if (options.length > 2) setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const runAiModerationCheck = async () => {
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    const combinedText = [title.trim(), question.trim(), description.trim(), cleanOptions.join(' | '), hashtags.trim()]
      .filter(Boolean)
      .join('\n');
    if (combinedText.length < 5) return null;
    setModLoading(true);
    setAppealSubmitted(false);
    try {
      const resp = await fetch('/api/ai/moderate-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contentType: 'poll',
          accountRole: user.role,
          text: combinedText,
          imageDataUrl: imageUrl.startsWith('data:image/') ? imageUrl : undefined,
        }),
      });
      const data = await resp.json();
      if (resp.ok && data.moderation) {
        setModResult(data.moderation);
        return data.moderation as {
          riskLevel: 'low' | 'medium' | 'high' | 'uncertain';
          decision: 'auto_approve' | 'hold_human_review' | 'block_with_appeal';
          allowAppeal: boolean;
          reason: string;
          flaggedCategories: string[];
          imageAnalyzed?: boolean;
        };
      }
      return null;
    } catch {
      return null;
    } finally {
      setModLoading(false);
    }
  };

  const handleSubmitAppeal = () => {
    if (!modResult || !onSubmitModerationAppeal || appealExplanation.trim().length < 10) return;
    onSubmitModerationAppeal({
      moderationItemId: `mod-${Date.now()}`,
      targetType: 'poll',
      targetTitle: title.trim() || 'Draft Poll',
      appellantUid: user.uid,
      appellantName: user.companyName || user.displayName,
      rejectionReason: `${modResult.reason}${modResult.flaggedCategories.length ? ` (${modResult.flaggedCategories.join(', ')})` : ''}`,
      appealMessage: appealExplanation.trim(),
    });
    setAppealSubmitted(true);
    setAppealExplanation('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (emergencyBlocked) {
      setError('Publishing is temporarily paused by Master Super Admin emergency controls.');
      return;
    }

    const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
    if (title.trim().length < 3) {
      setError('Enter a poll title (at least 3 characters).');
      return;
    }
    if (question.trim().length < 5) {
      setError('Enter a clear poll question.');
      return;
    }
    if (cleanOptions.length < 2) {
      setError('Provide at least 2 answer options.');
      return;
    }
    const durCheck = validatePollDuration(durationDays, allowedDurations);
    if (!durCheck.valid) {
      setError(durCheck.reason || 'Poll duration must be between 7 and 30 days.');
      return;
    }
    if (!permCheck.allowed) {
      setError(permCheck.reason);
      return;
    }
    if (isIndividual && commercialCheck.flagged) {
      setError(
        `Commercial content blocked on Individual accounts: ${commercialCheck.reasons.join(' • ')}. Switch to an approved Company, Brand, or Advertiser account.`
      );
      return;
    }

    let commercialLink: Poll['commercialLink'];
    if (isBusiness && companyUrl.trim()) {
      const urlCheck = validateExternalUrl(companyUrl);
      if (!urlCheck.valid || !urlCheck.sanitizedUrl || !urlCheck.domain) {
        setError(urlCheck.error || 'Please provide a valid HTTPS link.');
        return;
      }
      commercialLink = {
        url: urlCheck.sanitizedUrl,
        label: companyCta,
        domain: urlCheck.domain,
        clicks: 0,
      };
    }

    setSubmitting(true);
    try {
      // Server-side policy, hierarchy & 7-30 day validity enforcement before publishing
      const policyResp = await fetch('/api/polls/validate-access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish',
          role: user.role,
          userLocation: {
            countryCode: user.countryCode,
            stateProvince: user.stateProvince,
            city: user.city,
          },
          geoTarget,
          title: title.trim(),
          question: question.trim(),
          description: description.trim(),
          durationDays,
          hasCommercialLink: Boolean(companyUrl.trim()),
          commercialUrl: companyUrl.trim(),
        }),
      });
      const policyBody = await policyResp.json();
      if (!policyResp.ok || !policyBody.allowed) {
        setError(policyBody.reason || 'Poll rejected by backend geographic/policy rules.');
        setSubmitting(false);
        return;
      }

      // Multimodal AI safety & policy screening (text + optional poll image)
      const aiCheck = await runAiModerationCheck();
      if (aiCheck && aiCheck.decision === 'block_with_appeal') {
        setError(
          `Blocked by AI Safety Moderation (${aiCheck.flaggedCategories.join(', ') || 'policy violation'}): ${aiCheck.reason}`
        );
        setSubmitting(false);
        return;
      }
      const resolvedPollStatus: Poll['status'] =
        aiCheck && aiCheck.decision === 'hold_human_review' ? 'pending_moderation' : 'published';

      let txn: TransactionRecord | undefined;
      if (isBusiness && permCheck.requiresCompanyPayment) {
        const idempotencyKey = `poll_${user.uid}_${Date.now()}`;
        const resp = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idempotencyKey,
            gateway: 'sandbox',
            role: user.role,
            type: 'company_poll',
            referenceTitle: title.trim(),
            billingCountryCode: user.countryCode,
            selectedCountries: geoTarget.countries,
            selectedStates: geoTarget.states,
            selectedCities: geoTarget.cities,
            isWorldwide: geoTarget.isWorldwide,
            durationDays,
            includeFeatured,
            includeAdvancedAnalytics,
            includeAiReport,
            promoCode,
            expectedTotalUsd: quote.totalUsd,
          }),
        });
        const body = await resp.json();
        if (!resp.ok || !body.verified) {
          setError(body.error || 'Payment verification failed. Poll saved as draft.');
          setSubmitting(false);
          return;
        }
        txn = {
          id: body.transactionId,
          idempotencyKey,
          userId: user.uid,
          userName: user.companyName || user.displayName,
          accountRole: user.role,
          type: 'company_poll',
          referenceTitle: title.trim(),
          countries: geoTarget.countries,
          states: geoTarget.states,
          cities: geoTarget.cities,
          isWorldwide: geoTarget.isWorldwide,
          subtotalUsd: body.quote.subtotalUsd,
          taxUsd: body.quote.taxUsd,
          discountUsd: body.quote.discountUsd,
          totalUsd: body.quote.totalUsd,
          currency: body.quote.currency,
          gateway: 'sandbox',
          status: 'sandbox_verified',
          invoiceNumber: body.invoiceNumber,
          createdAt: body.verifiedAt,
        };
      }

      const now = new Date();
      const close = new Date(now.getTime() + durationDays * 86_400_000);
      const newPoll: Poll = {
        id: `poll-${Date.now()}`,
        title: title.trim(),
        question: question.trim(),
        description: description.trim(),
        category,
        subcategory: subcategory || undefined,
        hashtags: hashtags
          .split(',')
          .map((h) => h.trim().replace(/^#/, ''))
          .filter(Boolean)
          .slice(0, 8),
        creatorId: user.uid,
        creatorName: isBusiness && user.companyName ? user.companyName : user.displayName,
        creatorRole: user.role,
        creatorOrgCategoryGroup: user.orgCategoryGroup,
        creatorOrgSubType: user.orgSubType,
        creatorVerified: user.verificationStatus === 'verified',
        creatorCountry: user.countryCode,
        creatorState: user.stateProvince,
        creatorCity: user.city,
        imageUrl: imageUrl || undefined,
        imageAlt: imageAlt.trim() || undefined,
        options: cleanOptions.map((label, i) => ({
          id: `opt-${i + 1}`,
          label,
          votes: 0,
        })),
        totalVotes: 0,
        views: 1,
        likes: 0,
        shares: 0,
        shareClicks: 0,
        commentsEnabled,
        anonymousVoting,
        allowVoteChange,
        status: resolvedPollStatus,
        durationDays,
        createdAt: now.toISOString(),
        closesAt: close.toISOString(),
        originalLanguage,
        publicResultsEnabled: true,
        complianceDisclaimer: selectedCategoryObj?.complianceNote,
        distributionCountries: geoTarget.countries,
        distributionStates: geoTarget.states,
        distributionCities: geoTarget.cities,
        isWorldwide: geoTarget.isWorldwide,
        geoTarget,
        distributionPlanUsed: isBusiness ? `${user.role.toUpperCase()}_PAID` : user.planTier,
        distributionPaidAmount: txn ? txn.totalUsd : 0,
        isSponsored: isBusiness,
        commercialLink,
        geoStats: [],
        stateStats: [],
        cityStats: [],
        ageStats: [],
        genderStats: [],
        combinedStats: [],
        demographicDisclosedCount: 0,
        demographicUndisclosedCount: 0,
        trendData: [{ day: 'Today', votes: 0 }],
        comments: [],
      };

      onPublishPoll(newPoll, txn);
    } catch {
      setError('Could not publish poll. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Create a Verified Poll
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {isBusiness
              ? `Commercial ${user.role} publishing includes Country, State, and City targeting with server-verified pricing.`
              : `Default audience is locked to your registered location (${user.countryCode}${user.stateProvince ? ` · ${user.stateProvince}` : ''}${user.city ? ` · ${user.city}` : ''}). Non-commercial opinion polls only.`}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAiStudio}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-cyan-800 bg-blue-50 dark:bg-cyan-950/30 text-blue-700 dark:text-cyan-300 hover:bg-blue-100 dark:hover:bg-cyan-950/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          Generate with AI Studio
        </button>
      </div>

      {emergencyBlocked && (
        <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-start gap-3 text-sm text-rose-800 dark:text-rose-200">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <strong>Publishing paused by platform emergency controls.</strong>{' '}
            {config.emergencyControls.lastReason || 'Please try again once administration lifts the hold.'}
          </div>
        </div>
      )}

      {isIndividual && commercialCheck.flagged && (
        <div role="alert" className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
          <div className="space-y-1">
            <p className="font-semibold">Commercial or promotional content detected on an Individual account</p>
            <p>{commercialCheck.reasons.join(' • ')}</p>
          </div>
          <button
            type="button"
            onClick={() => onRequestUpgrade()}
            className="px-3.5 py-2 rounded-lg bg-amber-700 text-white font-semibold hover:bg-amber-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            View Business Plans
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Poll Details
            </h2>

            <div className="space-y-1.5">
              <label htmlFor="poll-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Poll Title
              </label>
              <input
                id="poll-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Public Transit Upgrades in Your City"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="poll-question" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Neutral Question
              </label>
              <textarea
                id="poll-question"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Write a clear, unbiased question..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="poll-description" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Context / Description (Optional)
              </label>
              <textarea
                id="poll-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add helpful background without steering voter answers..."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="poll-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Global Category ({GLOBAL_CATEGORIES.filter((c) => !c.archived).length})
                  </label>
                  <button
                    type="button"
                    disabled={aiCatLoading || title.trim().length < 3}
                    onClick={handleSuggestCategory}
                    className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 hover:underline disabled:opacity-40 cursor-pointer"
                  >
                    {aiCatLoading ? 'Suggesting…' : 'AI Suggest'}
                  </button>
                </div>
                <select
                  id="poll-category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setSubcategory('');
                  }}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                >
                  {POLL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="poll-duration" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Validity Duration (Strict 7–30 Days)
                </label>
                <select
                  id="poll-duration"
                  value={durationDays}
                  onChange={(e) => setDurationDays(Number(e.target.value))}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white tabular-nums"
                >
                  {allowedDurations.map((d) => (
                    <option key={d} value={d}>
                      {d} days {d === 7 ? '(Default)' : d === 30 ? '(Max allowed)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="poll-subcategory" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Subcategory (Optional)
                </label>
                <select
                  id="poll-subcategory"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                >
                  <option value="">General</option>
                  {(selectedCategoryObj?.subcategories || []).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="poll-lang" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Original Language
                </label>
                <select
                  id="poll-lang"
                  value={originalLanguage}
                  onChange={(e) => setOriginalLanguage(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                >
                  {SUPPORTED_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.name})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedCategoryObj?.complianceNote && (
              <p className="text-xs rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/30 px-3 py-2 text-amber-900 dark:text-amber-200">
                Compliance notice: {selectedCategoryObj.complianceNote}
              </p>
            )}
            {aiBiasNote && (
              <p className="text-xs rounded-lg border border-blue-200 dark:border-cyan-800/60 bg-blue-50/70 dark:bg-cyan-950/30 px-3 py-2 text-blue-900 dark:text-cyan-200">
                AI Neutrality check: {aiBiasNote}
              </p>
            )}

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Answer Options (2–10)
                </span>
                {options.length < 10 && (
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add option
                  </button>
                )}
              </div>
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Option ${idx + 1}`}
                    value={opt}
                    onChange={(e) => updateOption(idx, e.target.value)}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      aria-label={`Remove option ${idx + 1}`}
                      onClick={() => removeOption(idx)}
                      className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="poll-hashtags" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Hashtags (comma separated)
              </label>
              <input
                id="poll-hashtags"
                type="text"
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="Civic, Research, 2027"
                className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
              />
            </div>

            <div className="pt-2 flex flex-wrap gap-6 text-xs text-slate-700 dark:text-slate-300">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={anonymousVoting}
                  onChange={(e) => setAnonymousVoting(e.target.checked)}
                />
                Anonymous voting
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowVoteChange}
                  onChange={(e) => setAllowVoteChange(e.target.checked)}
                />
                Allow vote changes before close
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={commentsEnabled}
                  onChange={(e) => setCommentsEnabled(e.target.checked)}
                />
                Comments enabled
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <PollImageStudio
                isBusiness={isBusiness}
                imageUrl={imageUrl || undefined}
                imageAlt={imageAlt || undefined}
                onChange={(next) => {
                  setImageUrl(next.imageUrl || '');
                  setImageAlt(next.imageAlt || '');
                }}
              />
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    AI Text &amp; Image Safety Moderation
                  </span>{' '}
                  · Automatically runs before publication.
                </div>
                <button
                  type="button"
                  disabled={modLoading || title.trim().length < 3}
                  onClick={() => void runAiModerationCheck()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                  {modLoading ? 'Screening content…' : 'Pre-Check with AI Moderation'}
                </button>
              </div>

              {modResult && (
                <div
                  className={`rounded-xl border p-3.5 text-xs space-y-2 ${
                    modResult.decision === 'auto_approve'
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                      : modResult.decision === 'hold_human_review'
                      ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
                      : 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      {modResult.decision === 'auto_approve' ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <AlertTriangle className="h-4 w-4" />
                      )}
                      Moderation Risk: {modResult.riskLevel.toUpperCase()} ·{' '}
                      {modResult.decision === 'auto_approve'
                        ? 'Cleared to Publish'
                        : modResult.decision === 'hold_human_review'
                        ? 'Routed to Human Moderator Queue'
                        : 'Blocked — Appeal Available'}
                    </span>
                    {modResult.imageAnalyzed && <span>Text + Image Screened</span>}
                  </div>
                  <p>{modResult.reason}</p>
                  {modResult.flaggedCategories.length > 0 && (
                    <p className="text-[11px] opacity-90">
                      Policy categories: {modResult.flaggedCategories.join(', ')}
                    </p>
                  )}

                  {modResult.allowAppeal && onSubmitModerationAppeal && (
                    <div className="pt-2 border-t border-current/20 space-y-2">
                      {appealSubmitted ? (
                        <p className="font-semibold">
                          Appeal submitted to WEOPINION Human Moderation Review. You can track status from Administration.
                        </p>
                      ) : (
                        <>
                          <label className="block font-medium">
                            Disagree with this moderation decision? Request Human Review Appeal:
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={appealExplanation}
                              onChange={(e) => setAppealExplanation(e.target.value)}
                              placeholder="Explain why your poll complies with WEOPINION safety rules (min 10 chars)…"
                              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#060E1F] px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                            />
                            <button
                              type="button"
                              disabled={appealExplanation.trim().length < 10}
                              onClick={handleSubmitAppeal}
                              className="rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 px-3 py-1.5 text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                            >
                              Submit Appeal
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Strict Hierarchical Geographic Targeting */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6">
            <GeoTargetingSelector
              user={user}
              config={config}
              value={geoTarget}
              onChange={setGeoTarget}
              onRequestUpgrade={onRequestUpgrade}
            />
          </section>

          {/* Commercial Website / Product Links (Blocked on Individual Accounts) */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Commercial Website / Product Link
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {isBusiness ? 'HTTPS verified · Sponsored label applied' : 'Company, Brand & Advertiser accounts only'}
              </span>
            </div>
            {isBusiness ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label htmlFor="cta-url" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Official HTTPS URL
                  </label>
                  <input
                    id="cta-url"
                    type="url"
                    value={companyUrl}
                    onChange={(e) => setCompanyUrl(e.target.value)}
                    placeholder="https://yourcompany.com/product"
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="cta-label" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    CTA Label
                  </label>
                  <select
                    id="cta-label"
                    value={companyCta}
                    onChange={(e) => setCompanyCta(e.target.value as CtaLabel)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  >
                    {CTA_LABELS.map((lbl) => (
                      <option key={lbl} value={lbl}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Individual accounts are reserved for non-commercial public opinion polls. Purchase links, affiliate promotions, and brand campaigns require an approved Company, Brand, or Advertiser account.
              </p>
            )}
          </section>
        </div>

        {/* Right summary & Itemized Commercial Checkout */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-6 space-y-4 sticky top-24">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Publication Summary
            </h2>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <div className="flex justify-between gap-2">
                <span>Account Type</span>
                <span className="font-semibold capitalize text-slate-900 dark:text-white">
                  {user.role}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Target Audience</span>
                <span className="font-semibold text-right text-slate-900 dark:text-white">
                  {getLocationDisplayLabel(geoTarget)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Duration</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  {durationDays} days
                </span>
              </div>
            </div>

            {isBusiness && permCheck.requiresCompanyPayment ? (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                  <CreditCard className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                  <span>Itemized Invoice (Sandbox)</span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <label className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeFeatured}
                        onChange={(e) => setIncludeFeatured(e.target.checked)}
                      />
                      Featured placement
                    </span>
                    <span className="tabular-nums font-mono">${config.companyPricing.featuredPromotionUsd}</span>
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeAdvancedAnalytics}
                        onChange={(e) => setIncludeAdvancedAnalytics(e.target.checked)}
                      />
                      Advanced geo/demo analytics
                    </span>
                    <span className="tabular-nums font-mono">${config.companyPricing.advancedAnalyticsUsd}</span>
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                    <span className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={includeAiReport}
                        onChange={(e) => setIncludeAiReport(e.target.checked)}
                      />
                      AI research report
                    </span>
                    <span className="tabular-nums font-mono">${config.companyPricing.aiResearchReportUsd}</span>
                  </label>
                </div>

                <input
                  type="text"
                  aria-label="Promo code"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (try WEOPINION10)"
                  className="w-full px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                />

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  {quote.lineItems.map((item) => (
                    <div key={item.label} className="flex justify-between gap-2 text-slate-600 dark:text-slate-300">
                      <span className="truncate">{item.label}</span>
                      <span className="font-mono tabular-nums shrink-0">${item.amountUsd.toFixed(2)}</span>
                    </div>
                  ))}
                  {quote.discountUsd > 0 && (
                    <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                      <span>Discount</span>
                      <span className="font-mono tabular-nums">-${quote.discountUsd.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-slate-600 dark:text-slate-300">
                    <span>{quote.taxLabel}</span>
                    <span className="font-mono tabular-nums">${quote.taxUsd.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-900 dark:text-white">
                    <span>Total Payable</span>
                    <span className="font-mono tabular-nums">${quote.totalUsd.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                Total due: <strong className="text-slate-900 dark:text-white">Free</strong> under non-commercial Individual publishing rules.
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || emergencyBlocked}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {submitting
                ? 'Validating & Publishing...'
                : isBusiness && permCheck.requiresCompanyPayment
                ? `Pay $${quote.totalUsd.toFixed(2)} & Publish (Sandbox)`
                : 'Publish Verified Poll'}
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Paid distribution expands discovery reach within selected regions only. It never buys or modifies votes.
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
};
