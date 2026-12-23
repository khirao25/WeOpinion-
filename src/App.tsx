import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Globe2, Landmark, Moon, Plus, Search, Sparkles, Sun } from 'lucide-react';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { COUNTRIES, SOVEREIGN_COUNTRY_COUNT, getCountryByCode } from './data/countries';
import { GLOBAL_CATEGORIES, type GlobalCategory } from './data/categories';
import { SUPPORTED_LANGUAGES, getLanguageInfo, getUiText } from './data/languages';
import { getCitiesForState, getLocationDisplayLabel, getStatesForCountry } from './data/geography';
import { DEFAULT_PLATFORM_CONFIG } from './data/plans';
import {
  DEMO_USER,
  HERO_GLOBE_IMG,
  INITIAL_ACCOUNT_DIRECTORY,
  INITIAL_AD_CAMPAIGNS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CHANGE_REQUESTS,
  INITIAL_MODERATION_APPEALS,
  INITIAL_MODERATION_QUEUE,
  INITIAL_ORG_APPLICATIONS,
  INITIAL_ORG_PERSONNEL,
  INITIAL_POLLS,
  INITIAL_TEAM,
  INITIAL_TRANSACTIONS,
  SOCIAL_BACKDROP_IMG,
} from './data/seedData';
import type {
  AccountDirectoryEntry,
  AccountRole,
  AdCampaign,
  AuditLogEntry,
  EmergencyControls,
  IndividualPlanId,
  ModerationAppeal,
  ModerationItem,
  OrganizationApplication,
  OrgPersonnelRecord,
  OrgVerificationStatus,
  PlatformConfig,
  Poll,
  TeamMember,
  TransactionRecord,
  UserProfile,
  VerificationChangeRequest,
} from './types';
import { getPollGeoTarget, isUserInGeoTarget, rankFeedPolls } from './utils/rules';
import { BrandMark } from './components/BrandMark';
import { TopNav, type AppView } from './components/TopNav';
import { PollCard } from './components/PollCard';
import { CreatePollView, type PollDraftPrefill } from './components/CreatePollView';
import { AnalyticsReportView } from './components/AnalyticsReportView';
import { AIStudioView } from './components/AIStudioView';
import { BusinessDashboardView } from './components/BusinessDashboardView';
import { AdvertiserPortalView } from './components/AdvertiserPortalView';
import { PricingPlansView } from './components/PricingPlansView';
import { AdminConsoleView } from './components/AdminConsoleView';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { OrgOnboardingView } from './components/OrgOnboardingView';
import { SharePollModal } from './components/SharePollModal';
import { SharedPollLanding } from './components/SharedPollLanding';
import { AuthModal } from './components/AuthModal';
import { LegalModal } from './components/LegalModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  // Dual-theme support (defaults to deep executive dark mode honoring WEOPINION palette)
  const [isDark, setIsDark] = useState(true);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Core navigation state
  const [activeView, setActiveView] = useState<AppView>('explore');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // User & auth state
  const [user, setUser] = useState<UserProfile | null>(DEMO_USER);
  const [activeCountry, setActiveCountry] = useState<string>('IN');
  const [activeState, setActiveState] = useState<string>('Maharashtra');
  const [activeCity, setActiveCity] = useState<string>('Pune');
  const [isFirebaseAuthUser, setIsFirebaseAuthUser] = useState(false);

  // Platform data state (persisted cleanly in React + synced to Firestore for authenticated accounts)
  const [config, setConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [polls, setPolls] = useState<Poll[]>(INITIAL_POLLS);
  const [accounts, setAccounts] = useState<AccountDirectoryEntry[]>(INITIAL_ACCOUNT_DIRECTORY);
  const [userVotes, setUserVotes] = useState<Record<string, string>>({});
  const [likedPollIds, setLikedPollIds] = useState<string[]>([]);
  const [savedPollIds, setSavedPollIds] = useState<string[]>(DEMO_USER.savedPollIds);
  const [transactions, setTransactions] = useState<TransactionRecord[]>(INITIAL_TRANSACTIONS);
  const [campaigns, setCampaigns] = useState<AdCampaign[]>(INITIAL_AD_CAMPAIGNS);
  const [moderationQueue, setModerationQueue] = useState<ModerationItem[]>(INITIAL_MODERATION_QUEUE);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(INITIAL_TEAM);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [orgApplications, setOrgApplications] = useState<OrganizationApplication[]>(INITIAL_ORG_APPLICATIONS);
  const [changeRequests, setChangeRequests] = useState<VerificationChangeRequest[]>(INITIAL_CHANGE_REQUESTS);
  const [orgPersonnel, setOrgPersonnel] = useState<OrgPersonnelRecord[]>(INITIAL_ORG_PERSONNEL);
  const [moderationAppeals, setModerationAppeals] = useState<ModerationAppeal[]>(INITIAL_MODERATION_APPEALS);
  const [categories, setCategories] = useState<GlobalCategory[]>(GLOBAL_CATEGORIES);
  const [language, setLanguage] = useState<string>('en');
  const [sharePoll, setSharePoll] = useState<Poll | null>(null);
  const [sharedPollId, setSharedPollId] = useState<string | null>(null);
  const [directPollBlocked, setDirectPollBlocked] = useState<{ title: string; reason: string } | null>(null);

  const langInfo = useMemo(() => getLanguageInfo(language), [language]);
  const uiText = useMemo(() => getUiText(language), [language]);

  useEffect(() => {
    document.documentElement.lang = langInfo.code;
    document.documentElement.dir = langInfo.dir;
  }, [langInfo]);

  // Feed filters
  const [feedMode, setFeedMode] = useState<'for_you' | 'country' | 'worldwide' | 'trending' | 'latest' | 'saved'>('for_you');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Cross-view handoff
  const [selectedReportPollId, setSelectedReportPollId] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeView, selectedReportPollId]);
  const [pollPrefill, setPollPrefill] = useState<PollDraftPrefill | null>(null);
  const [highlightedPlan, setHighlightedPlan] = useState<IndividualPlanId | undefined>(undefined);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3600);
  };

  // Subscribe to real Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) return;
      setIsFirebaseAuthUser(true);
      try {
        const ref = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() as Partial<UserProfile>;
          setUser({
            ...DEMO_USER,
            ...data,
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: data.displayName || fbUser.displayName || 'WEOPINION Member',
            emailVerified: fbUser.emailVerified,
          });
          if (data.countryCode) setActiveCountry(data.countryCode);
        }
      } catch (err) {
        console.warn('Could not read Firestore user profile yet:', err);
      }
    });
    return unsub;
  }, []);

  const currentCountryCode = user?.countryCode || activeCountry;
  const currentState = user?.stateProvince ?? activeState;
  const currentCity = user?.city ?? activeCity;
  const currentCountry = getCountryByCode(currentCountryCode);
  const availablePreviewStates = getStatesForCountry(currentCountryCode);
  const availablePreviewCities = getCitiesForState(currentCountryCode, currentState);

  // Enforce strict geo-targeting & authentic landing view on direct ?poll=<id> deep links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const deepPollId = params.get('poll');
    if (!deepPollId) {
      setDirectPollBlocked(null);
      setSharedPollId(null);
      return;
    }
    const targetPoll = polls.find((p) => p.id === deepPollId);
    if (!targetPoll) return;
    setSharedPollId(targetPoll.id);
    const access = isUserInGeoTarget(
      { countryCode: currentCountryCode, stateProvince: currentState, city: currentCity },
      getPollGeoTarget(targetPoll),
      config.emergencyControls
    );
    if (!access.allowed) {
      setDirectPollBlocked({
        title: targetPoll.title,
        reason: access.reason || 'You are outside the permitted geographic audience for this poll.',
      });
    } else {
      setDirectPollBlocked(null);
    }
  }, [polls, currentCountryCode, currentState, currentCity, config.emergencyControls]);

  const rankedPolls = useMemo(
    () =>
      rankFeedPolls(
        polls,
        currentCountryCode,
        user?.followingIds || [],
        feedMode,
        savedPollIds,
        categoryFilter,
        searchQuery,
        currentState,
        currentCity,
        config.emergencyControls
      ),
    [polls, user, currentCountryCode, currentState, currentCity, feedMode, savedPollIds, categoryFilter, searchQuery, config.emergencyControls]
  );

  const selectedReportPoll = useMemo(
    () => polls.find((p) => p.id === selectedReportPollId) || polls[0] || null,
    [polls, selectedReportPollId]
  );

  const addAuditLog = (action: string, target: string, details: string) => {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      actorId: user?.uid || 'anon',
      actorName: user?.displayName || 'System',
      action,
      target,
      details,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [entry, ...prev]);
  };

  const handleGoogleSignIn = async (role: AccountRole, countryCode: string) => {
    const cred = await signInWithPopup(auth, googleProvider);
    const fbUser = cred.user;
    const safeRole: AccountRole = role === 'admin' ? 'individual' : role;
    const profile: UserProfile = {
      ...DEMO_USER,
      uid: fbUser.uid,
      fullName: fbUser.displayName || 'WEOPINION Member',
      displayName: fbUser.displayName || 'WEOPINION Member',
      email: fbUser.email || '',
      photoURL: fbUser.photoURL || undefined,
      countryCode,
      role: safeRole,
      emailVerified: fbUser.emailVerified,
      planTier: 'FREE',
      verificationStatus: fbUser.emailVerified ? 'verified' : 'pending',
    };
    try {
      await setDoc(
        doc(db, 'users', fbUser.uid),
        {
          uid: profile.uid,
          displayName: profile.displayName,
          fullName: profile.fullName,
          email: profile.email,
          countryCode: profile.countryCode,
          role: profile.role,
          planTier: 'FREE',
          verificationStatus: profile.verificationStatus,
          publicIdentityConsent: profile.publicIdentityConsent,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
    }
    setUser(profile);
    setActiveCountry(countryCode);
    setIsFirebaseAuthUser(true);
    notify(`Signed in as ${profile.displayName} (${getCountryByCode(countryCode).name})`);
  };

  const handleDemoSignIn = (role: AccountRole, countryCode: string) => {
    setUser({
      ...DEMO_USER,
      role,
      countryCode,
    });
    setActiveCountry(countryCode);
    notify(`Active preview account: ${role} · ${getCountryByCode(countryCode).name}`);
  };

  const handleCompleteIndividualSignup = (profile: UserProfile) => {
    setUser(profile);
    setActiveCountry(profile.countryCode);
    if (profile.stateProvince) setActiveState(profile.stateProvince);
    if (profile.city) setActiveCity(profile.city);
    setAccounts((prev) => [
      {
        uid: profile.uid,
        name: profile.fullName,
        email: profile.email,
        role: 'individual',
        countryCode: profile.countryCode,
        stateProvince: profile.stateProvince || '',
        city: profile.city || '',
        planTier: 'FREE',
        verificationStatus: profile.verificationStatus,
        suspended: false,
        pollsPublished: 0,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    addAuditLog(
      'INDIVIDUAL_REGISTERED',
      profile.uid,
      `Verified Individual registered (${profile.email}, ${profile.countryCode}) with dual Email & SMS OTP.`
    );
    notify(`Welcome to WEOPINION, ${profile.displayName}! Verified Individual badge active.`);
  };

  const handleSubmitChangeRequest = (req: VerificationChangeRequest) => {
    setChangeRequests((prev) => [req, ...prev]);
    addAuditLog(
      'CHANGE_REQUEST_SUBMITTED',
      req.id,
      `${req.userName} requested verified ${req.field} change (${req.currentValue} -> ${req.requestedValue}).`
    );
    notify('Exceptional change request submitted for Master Super Admin review.');
  };

  const handleReviewChangeRequest = (
    id: string,
    status: 'approved' | 'rejected',
    reviewerNote: string
  ) => {
    const target = changeRequests.find((r) => r.id === id);
    setChangeRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status, adminNote: reviewerNote, updatedAt: new Date().toISOString() }
          : r
      )
    );
    if (status === 'approved' && target && user && target.userId === user.uid) {
      if (target.field === 'countryCode') {
        setUser((prev) => (prev ? { ...prev, countryCode: target.requestedValue } : prev));
        setActiveCountry(target.requestedValue);
      } else if (target.field === 'email') {
        setUser((prev) => (prev ? { ...prev, email: target.requestedValue } : prev));
      } else if (target.field === 'phone') {
        setUser((prev) => (prev ? { ...prev, phone: target.requestedValue } : prev));
      }
    }
    addAuditLog(
      'CHANGE_REQUEST_DECISION',
      id,
      `Master Super Admin marked change request ${status}: ${reviewerNote} (historical votes untouched).`
    );
  };

  const handleInvitePersonnel = (record: OrgPersonnelRecord) => {
    setOrgPersonnel((prev) => [record, ...prev]);
    addAuditLog(
      'PERSONNEL_INVITED',
      record.id,
      `Invited ${record.fullName} (${record.designation}) under ${record.orgName}.`
    );
    notify(`Invited ${record.fullName} as linked organization personnel.`);
  };

  const handleUpdatePersonnelStatus = (
    id: string,
    status: OrgPersonnelRecord['affiliationStatus']
  ) => {
    setOrgPersonnel((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              affiliationStatus: status,
              verificationStatus: status === 'revoked' ? 'revoked' : status === 'active' ? 'verified' : p.verificationStatus,
              updatedAt: new Date().toISOString(),
            }
          : p
      )
    );
    addAuditLog(
      'PERSONNEL_STATUS_UPDATED',
      id,
      `Updated organization personnel affiliation status to ${status}.`
    );
  };

  const handleSubmitModerationAppeal = (
    appeal: Omit<ModerationAppeal, 'id' | 'createdAt' | 'status'>
  ) => {
    const entry: ModerationAppeal = {
      ...appeal,
      id: `app-${Date.now()}`,
      status: 'pending_human_review',
      createdAt: new Date().toISOString(),
    };
    setModerationAppeals((prev) => [entry, ...prev]);
    addAuditLog(
      'MODERATION_APPEAL_SUBMITTED',
      entry.id,
      `${entry.appellantName} appealed AI moderation decision on "${entry.targetTitle}".`
    );
    notify('Moderation appeal submitted for human review.');
  };

  const handleResolveAppeal = (
    id: string,
    status: 'upheld' | 'restored',
    adminDecisionNote: string
  ) => {
    setModerationAppeals((prev) =>
      prev.map((a) =>
        a.id === id
          ? { ...a, status, adminDecisionNote, resolvedAt: new Date().toISOString() }
          : a
      )
    );
    addAuditLog('MODERATION_APPEAL_RESOLVED', id, `Appeal marked ${status}: ${adminDecisionNote}`);
  };

  const handleSignOut = async () => {
    if (isFirebaseAuthUser) {
      await signOut(auth);
      setIsFirebaseAuthUser(false);
    }
    setUser(null);
    setActiveView('explore');
    notify('Signed out of WEOPINION.');
  };

  const handleVote = (pollId: string, optionId: string) => {
    const prevOption = userVotes[pollId];
    if (prevOption === optionId) return;

    const voterCountry = user?.countryCode || activeCountry;
    setUserVotes((prev) => ({ ...prev, [pollId]: optionId }));
    setPolls((prev) =>
      prev.map((poll) => {
        if (poll.id !== pollId) return poll;
        const nextOptions = poll.options.map((opt) => {
          if (opt.id === optionId) return { ...opt, votes: opt.votes + 1 };
          if (prevOption && opt.id === prevOption) {
            return { ...opt, votes: Math.max(0, opt.votes - 1) };
          }
          return opt;
        });
        const nextTotal = nextOptions.reduce((s, o) => s + o.votes, 0);
        const existingGeo = poll.geoStats.find((g) => g.countryCode === voterCountry);
        const nextGeo = prevOption
          ? poll.geoStats
          : existingGeo
          ? poll.geoStats.map((g) =>
              g.countryCode === voterCountry ? { ...g, votes: g.votes + 1 } : g
            )
          : [...poll.geoStats, { countryCode: voterCountry, votes: 1 }];
        return { ...poll, options: nextOptions, totalVotes: nextTotal, geoStats: nextGeo };
      })
    );
    notify(prevOption ? 'Your vote was updated.' : 'Verified vote recorded.');
  };

  const handleLike = (pollId: string) => {
    const already = likedPollIds.includes(pollId);
    setLikedPollIds((prev) =>
      already ? prev.filter((id) => id !== pollId) : [...prev, pollId]
    );
    setPolls((prev) =>
      prev.map((p) =>
        p.id === pollId ? { ...p, likes: Math.max(0, p.likes + (already ? -1 : 1)) } : p
      )
    );
  };

  const handleSave = (pollId: string) => {
    const already = savedPollIds.includes(pollId);
    setSavedPollIds((prev) =>
      already ? prev.filter((id) => id !== pollId) : [...prev, pollId]
    );
    notify(already ? 'Removed from saved polls.' : 'Saved to your collection.');
  };

  const handleShare = (poll: Poll) => {
    setSharePoll(poll);
  };

  const handleShareRecorded = (pollId: string, channel: string) => {
    setPolls((prev) =>
      prev.map((p) =>
        p.id === pollId
          ? { ...p, shares: p.shares + 1, shareClicks: (p.shareClicks || 0) + 1 }
          : p
      )
    );
    notify(`Shared poll via ${channel.replace('_', ' ')}.`);
  };

  const handleComment = (pollId: string, text: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setPolls((prev) =>
      prev.map((p) =>
        p.id === pollId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `cmt-${Date.now()}`,
                  authorId: user.uid,
                  authorName: user.displayName,
                  authorRole: user.role,
                  authorVerified: user.verificationStatus === 'verified',
                  text,
                  createdAt: new Date().toISOString(),
                  likes: 0,
                },
              ],
            }
          : p
      )
    );
    notify('Comment posted.');
  };

  const handleReportPoll = (poll: Poll) => {
    const item: ModerationItem = {
      id: `mod-${Date.now()}`,
      targetType: 'poll',
      targetId: poll.id,
      title: `Reported poll: ${poll.title}`,
      reason: 'User flagged for moderator review',
      riskScore: 35,
      status: 'open',
      reportedBy: user?.displayName || 'Guest',
      createdAt: new Date().toISOString(),
      aiNote: 'Queued for human moderator inspection.',
    };
    setModerationQueue((prev) => [item, ...prev]);
    notify('Poll submitted to moderation queue for human review.');
  };

  const handleCommercialClick = (pollId: string) => {
    setPolls((prev) =>
      prev.map((p) =>
        p.id === pollId && p.commercialLink
          ? {
              ...p,
              commercialLink: {
                ...p.commercialLink,
                clicks: p.commercialLink.clicks + 1,
              },
            }
          : p
      )
    );
  };

  const handlePublishPoll = (poll: Poll, txn?: TransactionRecord) => {
    setPolls((prev) => [poll, ...prev]);
    if (txn) {
      setTransactions((prev) => [txn, ...prev]);
      addAuditLog('COMPANY_POLL_PAID', txn.invoiceNumber, `Verified ${txn.status} checkout for "${poll.title}" ($${txn.totalUsd.toFixed(2)}).`);
    } else {
      addAuditLog('POLL_PUBLISHED', poll.id, `Published "${poll.title}" (${poll.isWorldwide ? 'Worldwide' : poll.distributionCountries.join(', ')}).`);
    }
    setActiveView('explore');
    setFeedMode(poll.isWorldwide ? 'worldwide' : 'for_you');
    notify(`Published "${poll.title}" successfully.`);
  };

  const handleUpgradePlan = async (planId: IndividualPlanId, cadence: 'monthly' | 'annual') => {
    if (!user) return;
    const plan = config.individualPlans.find((p) => p.id === planId);
    const amount = plan ? (cadence === 'monthly' ? plan.monthlyPriceUsd : plan.annualPriceUsd) : 0;
    const idempotencyKey = `sub_${user.uid}_${planId}_${Date.now()}`;
    const resp = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        idempotencyKey,
        gateway: 'sandbox',
        type: 'subscription',
        referenceTitle: `WEOPINION ${planId} (${cadence})`,
        billingCountryCode: user.countryCode,
        selectedCountries: [user.countryCode],
        isWorldwide: planId === 'GLOBAL' || planId === 'PROFESSIONAL',
        expectedTotalUsd: amount,
      }),
    });
    const body = await resp.json();
    if (body.verified) {
      setUser({ ...user, planTier: planId, subscriptionCadence: cadence });
      if (amount > 0) {
        setTransactions((prev) => [
          {
            id: body.transactionId,
            idempotencyKey,
            userId: user.uid,
            userName: user.displayName,
            accountRole: user.role,
            type: 'subscription',
            referenceTitle: `WEOPINION ${planId} (${cadence})`,
            countries: [user.countryCode],
            isWorldwide: planId === 'GLOBAL' || planId === 'PROFESSIONAL',
            subtotalUsd: amount,
            taxUsd: 0,
            discountUsd: 0,
            totalUsd: amount,
            currency: 'USD',
            gateway: 'sandbox',
            status: 'sandbox_verified',
            invoiceNumber: body.invoiceNumber,
            createdAt: body.verifiedAt,
          },
          ...prev,
        ]);
      }
      addAuditLog('PLAN_UPDATED', planId, `Switched plan to ${planId} (${cadence}) via sandbox verification.`);
    }
  };

  const handleSaveAiInsight = (pollId: string, summary: string) => {
    setPolls((prev) =>
      prev.map((p) => (p.id === pollId ? { ...p, aiInsightSummary: summary } : p))
    );
    notify('AI Opinion Intelligence saved to poll report.');
  };

  const handleRequireUser = (view: AppView) => {
    if (!user && view !== 'explore' && view !== 'orgs') {
      setAuthModalOpen(true);
      return;
    }
    setSharedPollId(null);
    setActiveView(view);
  };

  const totalPlatformVotes = polls.reduce((s, p) => s + p.totalVotes, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#060E1F] dark:text-slate-100 relative">
      {/* Subtle social-media-style branded backdrop strip at top of viewport */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden z-0"
      >
        <img
          src={SOCIAL_BACKDROP_IMG}
          alt=""
          className="w-full h-full object-cover opacity-25 dark:opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-slate-50/80 to-slate-50 dark:via-[#060E1F]/75 dark:to-[#060E1F]" />
      </div>

      <TopNav
        activeView={activeView}
        onNavigate={handleRequireUser}
        user={user}
        language={language}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {sharedPollId && polls.find((p) => p.id === sharedPollId) && activeView === 'explore' ? (
          <SharedPollLanding
            poll={polls.find((p) => p.id === sharedPollId)!}
            user={user}
            onBackToFeed={() => {
              setSharedPollId(null);
              if (window.location.search.includes('poll=')) {
                window.history.replaceState({}, '', window.location.pathname);
              }
            }}
            onVoteNow={() => {
              if (!user) {
                setAuthModalOpen(true);
              } else {
                setSharedPollId(null);
              }
            }}
            onOpenShare={() => setSharePoll(polls.find((p) => p.id === sharedPollId)!)}
          />
        ) : activeView === 'explore' && (
          <div className="space-y-8">
            {directPollBlocked && (
              <div role="alert" className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">Access Restricted · {directPollBlocked.title}</p>
                  <p>{directPollBlocked.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDirectPollBlocked(null)}
                  className="px-3 py-1 rounded-md border border-amber-400 dark:border-amber-700 font-medium cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Editorial Split Hero Banner */}
            <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#060E1F] text-white">
              <img
                src={HERO_GLOBE_IMG}
                alt="Global network visualization"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover opacity-75"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#060E1F] via-[#060E1F]/85 to-[#060E1F]/25"
              />
              <div className="relative z-10 p-6 sm:p-10 lg:p-12 max-w-2xl space-y-5">
                <p className="text-xs font-medium tracking-wide text-cyan-300">
                  Our Voices. Our Opinions. Our World.
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1]">
                  {uiText.heroTitle}
                </h1>
                <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed max-w-xl">
                  {uiText.heroSubtitle}
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => handleRequireUser('create')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    {uiText.createPoll}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('orgs')}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg border border-blue-300/40 bg-white/5 text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    <Landmark className="w-4 h-4" aria-hidden="true" />
                    Register Organization
                  </button>
                </div>
              </div>
            </section>

            {/* Clean full-width KPI & workspace toolbar row below hero */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 sm:gap-6 text-xs text-slate-600 dark:text-slate-400">
                <span className="tabular-nums">
                  <strong className="text-slate-900 dark:text-white">{totalPlatformVotes.toLocaleString()}</strong> verified votes
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="tabular-nums">
                  <strong className="text-slate-900 dark:text-white">{SOVEREIGN_COUNTRY_COUNT}</strong> nations &amp; <strong className="text-slate-900 dark:text-white">{COUNTRIES.length - SOVEREIGN_COUNTRY_COUNT}</strong> territories
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span className="tabular-nums">
                  <strong className="text-slate-900 dark:text-white">{categories.filter((c) => !c.archived).length}</strong> categories · <strong className="text-slate-900 dark:text-white">{SUPPORTED_LANGUAGES.length}</strong> languages
                </span>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span>
                  Audience:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {getLocationDisplayLabel({
                      countries: [currentCountryCode],
                      states: currentState ? [currentState] : [],
                      cities: currentCity ? [currentCity] : [],
                      isWorldwide: false,
                    })}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Preview feed country"
                  value={currentCountryCode}
                  onChange={(e) => {
                    const code = e.target.value;
                    const firstSt = getStatesForCountry(code)[0]?.name || '';
                    const firstCt = firstSt ? getCitiesForState(code, firstSt)[0]?.name || '' : '';
                    setActiveCountry(code);
                    setActiveState(firstSt);
                    setActiveCity(firstCt);
                    if (user) {
                      setUser({ ...user, countryCode: code, stateProvince: firstSt, city: firstCt });
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-800 dark:text-slate-200"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.flag} {c.name}
                    </option>
                  ))}
                </select>
                {availablePreviewStates.length > 0 && (
                  <select
                    aria-label="Preview feed state"
                    value={currentState}
                    onChange={(e) => {
                      const st = e.target.value;
                      const firstCt = st ? getCitiesForState(currentCountryCode, st)[0]?.name || '' : '';
                      setActiveState(st);
                      setActiveCity(firstCt);
                      if (user) setUser({ ...user, stateProvince: st, city: firstCt });
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All States</option>
                    {availablePreviewStates.map((st) => (
                      <option key={st.code} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                )}
                {availablePreviewCities.length > 0 && (
                  <select
                    aria-label="Preview feed city"
                    value={currentCity}
                    onChange={(e) => {
                      const ct = e.target.value;
                      setActiveCity(ct);
                      if (user) setUser({ ...user, city: ct });
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-800 dark:text-slate-200"
                  >
                    <option value="">All Cities</option>
                    {availablePreviewCities.map((ct) => (
                      <option key={ct.name} value={ct.name}>
                        {ct.name}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Interface language"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-800 dark:text-slate-200"
                >
                  {SUPPORTED_LANGUAGES.filter((l) =>
                    (config.enabledLanguages || SUPPORTED_LANGUAGES.map((x) => x.code)).includes(l.code)
                  ).map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} ({l.code}){l.dir === 'rtl' ? ' · RTL' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  onClick={() => setIsDark((d) => !d)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                  {isDark ? 'Light' : 'Dark'}
                </button>
                <PWAInstallButton />
              </div>
            </div>

            {/* Country-aware feed filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#0B1630] border border-slate-200 dark:border-slate-800">
                {[
                  { id: 'for_you', label: 'For You' },
                  { id: 'country', label: currentCountry.name },
                  { id: 'worldwide', label: 'Worldwide' },
                  { id: 'trending', label: 'Trending' },
                  { id: 'latest', label: 'Latest' },
                  { id: 'saved', label: 'Saved' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFeedMode(tab.id as typeof feedMode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      feedMode === tab.id
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="text"
                    aria-label="Search polls"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search polls or #hashtags..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-900 dark:text-white"
                  />
                </div>
                <select
                  aria-label="Filter by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-800 dark:text-slate-200"
                >
                  <option value="All">All Categories ({categories.filter((c) => !c.archived).length})</option>
                  {categories.filter((c) => !c.archived).map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Poll discovery grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-8 space-y-5">
                {rankedPolls.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-10 text-center space-y-3">
                    <Globe2 className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      No polls match this country or filter yet
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Try switching to Worldwide or create the first poll targeted to {currentCountry.name}.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRequireUser('create')}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 cursor-pointer"
                    >
                      Create First Poll
                    </button>
                  </div>
                ) : (
                  rankedPolls.map((poll) => (
                    <PollCard
                      key={poll.id}
                      poll={poll}
                      user={user}
                      teamMembers={teamMembers}
                      activeLanguage={language}
                      emergencyControls={config.emergencyControls}
                      selectedOptionId={userVotes[poll.id]}
                      isLiked={likedPollIds.includes(poll.id)}
                      isSaved={savedPollIds.includes(poll.id)}
                      onVote={handleVote}
                      onLike={handleLike}
                      onSave={handleSave}
                      onShare={handleShare}
                      onComment={handleComment}
                      onReport={handleReportPoll}
                      onCommercialClick={handleCommercialClick}
                      onOpenReport={(p) => {
                        setSelectedReportPollId(p.id);
                        setActiveView('analytics');
                      }}
                    />
                  ))
                )}
              </div>

              {/* Right contextual sidebar */}
              <aside className="lg:col-span-4 space-y-5">
                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Country Visibility Rules
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Every individual poll defaults to your registered country ({currentCountry.flag} {currentCountry.name}). Free accounts distribute locally only; Premium unlocks multi-country targeting and Global unlocks Worldwide discovery.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveView('pricing')}
                    className="w-full py-2 text-xs font-semibold rounded-lg border border-blue-200 dark:border-cyan-800 text-blue-700 dark:text-cyan-300 hover:bg-blue-50 dark:hover:bg-cyan-950/30 transition-colors cursor-pointer"
                  >
                    Compare Plans & Limits
                  </button>
                </section>

                {polls.find((p) => p.topicOfTheDay) && (
                  <section className="rounded-xl border border-blue-200 dark:border-cyan-900/60 bg-gradient-to-br from-blue-50 to-cyan-50/50 dark:from-[#0B1E42] dark:to-[#08132B] p-5 space-y-2.5">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-cyan-400">
                      <Sparkles className="w-3.5 h-3.5" />
                      Topic of the Day
                    </div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                      {polls.find((p) => p.topicOfTheDay)!.title}
                    </h2>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {polls.find((p) => p.topicOfTheDay)!.question}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSharedPollId(polls.find((p) => p.topicOfTheDay)!.id)}
                      className="text-xs font-semibold text-blue-700 dark:text-cyan-400 hover:underline cursor-pointer"
                    >
                      Open Shared Poll Card →
                    </button>
                  </section>
                )}

                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-5 space-y-3">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Quick Workspaces
                  </h2>
                  <div className="space-y-1.5 text-xs">
                    {[
                      { label: 'Register Organization (Groups B–I)', view: 'orgs' as AppView },
                      { label: 'AI Poll & Post Studio', view: 'ai' as AppView },
                      { label: 'Company & Brand Dashboard', view: 'business' as AppView },
                      { label: 'Advertiser Campaign Portal', view: 'advertiser' as AppView },
                      { label: 'Admin & Revenue Console', view: 'admin' as AppView },
                      { label: 'Verification & Privacy Settings', view: 'profile' as AppView },
                    ].map((link) => (
                      <button
                        key={link.view}
                        type="button"
                        onClick={() => handleRequireUser(link.view)}
                        className="block w-full text-left px-3 py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {link.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] p-5 space-y-2">
                  <p className="text-[11px] font-semibold text-blue-700 dark:text-cyan-400">
                    Sponsored · {campaigns[0]?.advertiserName}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {campaigns[0]?.headline}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {campaigns[0]?.bodyCopy}
                  </p>
                </section>
              </aside>
            </div>
          </div>
        )}

        {activeView === 'create' && user && (
          <CreatePollView
            user={user}
            config={config}
            prefill={pollPrefill}
            onClearPrefill={() => setPollPrefill(null)}
            onPublishPoll={handlePublishPoll}
            onOpenAiStudio={() => setActiveView('ai')}
            onRequestUpgrade={(plan) => {
              setHighlightedPlan(plan);
              setActiveView('pricing');
            }}
            onSubmitModerationAppeal={handleSubmitModerationAppeal}
          />
        )}

        {activeView === 'orgs' && (
          <OrgOnboardingView
            user={user}
            applications={orgApplications}
            onRequireAuth={() => setAuthModalOpen(true)}
            onSubmitApplication={(app) => {
              setOrgApplications((prev) => [app, ...prev]);
              addAuditLog('ORG_APPLICATION_SUBMITTED', app.id, `Submitted ${app.orgName} (${app.subType}) for Verification Admin review.`);
              notify(`Submitted ${app.orgName} for Verification Admin review.`);
            }}
          />
        )}

        {activeView === 'analytics' && selectedReportPoll && (
          <AnalyticsReportView
            poll={selectedReportPoll}
            config={config}
            user={user}
            teamMembers={teamMembers}
            onBack={() => setActiveView('explore')}
            onSaveAiInsight={handleSaveAiInsight}
          />
        )}

        {activeView === 'ai' && (
          <AIStudioView
            defaultCountry={currentCountry.name}
            onUseInCreatePoll={(draft) => {
              setPollPrefill(draft);
              handleRequireUser('create');
            }}
          />
        )}

        {activeView === 'business' && user && (
          <BusinessDashboardView
            user={user}
            polls={polls}
            transactions={transactions}
            teamMembers={teamMembers}
            personnel={orgPersonnel}
            onCreatePoll={() => setActiveView('create')}
            onOpenAdvertiser={() => setActiveView('advertiser')}
            onOpenReport={(p) => {
              setSelectedReportPollId(p.id);
              setActiveView('analytics');
            }}
            onInviteMember={(email, permission) => {
              setTeamMembers((prev) => [
                ...prev,
                {
                  id: `tm-${Date.now()}`,
                  name: email.split('@')[0],
                  email,
                  permission,
                  status: 'invited',
                },
              ]);
              notify(`Invited ${email} as ${permission.replace('_', ' ')}.`);
            }}
            onInvitePersonnel={handleInvitePersonnel}
            onUpdatePersonnelStatus={handleUpdatePersonnelStatus}
          />
        )}

        {activeView === 'advertiser' && user && (
          <AdvertiserPortalView
            user={user}
            campaigns={campaigns}
            onCreateCampaign={(c) => {
              setCampaigns((prev) => [c, ...prev]);
              addAuditLog('AD_CAMPAIGN_SUBMITTED', c.id, `Submitted "${c.title}" for compliance review.`);
              notify('Campaign submitted for compliance review.');
            }}
          />
        )}

        {activeView === 'pricing' && user && (
          <PricingPlansView
            user={user}
            config={config}
            highlightedPlan={highlightedPlan}
            onUpgradePlan={handleUpgradePlan}
          />
        )}

        {activeView === 'admin' && (
          <AdminConsoleView
            config={config}
            polls={polls}
            accounts={accounts}
            transactions={transactions}
            moderationQueue={moderationQueue}
            auditLogs={auditLogs}
            orgApplications={orgApplications}
            categories={categories}
            changeRequests={changeRequests}
            orgPersonnel={orgPersonnel}
            moderationAppeals={moderationAppeals}
            onUpdateConfig={(next, reason) => {
              setConfig(next);
              addAuditLog('CONFIG_UPDATED', 'platformConfig', reason || 'Updated pricing and privacy thresholds.');
              notify('Global platform configuration updated.');
            }}
            onUpdateEmergencyControls={(next: EmergencyControls, reason: string) => {
              setConfig((prev) => ({ ...prev, emergencyControls: next }));
              addAuditLog('EMERGENCY_CONTROL', 'platform', reason);
              notify(reason);
            }}
            onUpdateAccount={(uid, patch, reason) => {
              setAccounts((prev) => prev.map((a) => (a.uid === uid ? { ...a, ...patch } : a)));
              addAuditLog('ACCOUNT_UPDATED', uid, reason);
              notify(reason);
            }}
            onResolveModeration={(id, decision) => {
              setModerationQueue((prev) =>
                prev.map((m) => (m.id === id ? { ...m, status: decision } : m))
              );
              addAuditLog('MODERATION_DECISION', id, `Moderator marked item ${decision}.`);
              notify(`Moderation item marked ${decision}.`);
            }}
            onUpdateOrgApplication={(id: string, status: OrgVerificationStatus, adminNote?: string) => {
              setOrgApplications((prev) =>
                prev.map((a) =>
                  a.id === id
                    ? { ...a, status, adminNote, updatedAt: new Date().toISOString() }
                    : a
                )
              );
              addAuditLog('ORG_VERIFICATION_DECISION', id, `Verification Admin marked application ${status}.`);
            }}
            onToggleCategoryFlag={(catId: string, flag: 'featured' | 'restricted' | 'archived') => {
              setCategories((prev) =>
                prev.map((c) => (c.id === catId ? { ...c, [flag]: !c[flag] } : c))
              );
              addAuditLog('CATEGORY_UPDATED', catId, `Toggled ${flag} flag on category ${catId}.`);
            }}
            onReviewChangeRequest={handleReviewChangeRequest}
            onAdminUpdatePersonnelStatus={handleUpdatePersonnelStatus}
            onResolveAppeal={handleResolveAppeal}
          />
        )}

        {activeView === 'profile' && user && (
          <ProfileSettingsView
            user={user}
            isDark={isDark}
            changeRequests={changeRequests.filter((r) => r.userId === user.uid)}
            onToggleTheme={() => setIsDark((d) => !d)}
            onUpdateUser={(patch) => {
              setUser((prev) => (prev ? { ...prev, ...patch } : prev));
              if (patch.countryCode) setActiveCountry(patch.countryCode);
            }}
            onSubmitChangeRequest={handleSubmitChangeRequest}
            onSignOut={handleSignOut}
            onOpenLegal={() => setLegalModalOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#060E1F] mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="inline-flex items-center gap-2.5">
            <BrandMark variant="symbol" size={22} />
            <p>© {new Date().getFullYear()} WEOPINION · Real People. Verified Opinions. Live Insights.</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setActiveView('pricing')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Pricing
            </button>
            <button type="button" onClick={() => setActiveView('advertiser')} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Advertise
            </button>
            <button type="button" onClick={() => setLegalModalOpen(true)} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Privacy & DPDP/GDPR
            </button>
            <button type="button" onClick={() => setLegalModalOpen(true)} className="hover:text-slate-900 dark:hover:text-white cursor-pointer">
              Terms & Ad Policy
            </button>
          </div>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onDemoSignIn={handleDemoSignIn}
        onCompleteIndividualSignup={handleCompleteIndividualSignup}
        onOpenOrgOnboarding={() => {
          setAuthModalOpen(false);
          setActiveView('orgs');
        }}
      />

      <SharePollModal
        poll={sharePoll}
        onClose={() => setSharePoll(null)}
        onShareRecorded={handleShareRecorded}
      />

      <LegalModal open={legalModalOpen} onClose={() => setLegalModalOpen(false)} />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-lg border border-blue-200 dark:border-cyan-800 bg-white dark:bg-[#0B1630] px-4 py-2.5 text-xs font-medium text-slate-900 dark:text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
