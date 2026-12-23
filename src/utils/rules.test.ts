import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PLATFORM_CONFIG } from '../data/plans.ts';
import { DEMO_USER, INITIAL_POLLS } from '../data/seedData.ts';
import { validateGeoHierarchy } from '../data/geography.ts';
import {
  applyCombinedPrivacyThreshold,
  applyGeoPrivacyThreshold,
  calculateCompanyPollQuote,
  detectCommercialContent,
  evaluateDistributionPermission,
  evaluateIndividualGeoPermission,
  isUserInGeoTarget,
  rankFeedPolls,
  validateExternalUrl,
  validateVoteEligibility,
} from './rules.ts';

describe('WEOPINION Strict Hierarchical Geo Targeting & Business Rules', () => {
  it('validates Country -> State -> City parent-child hierarchy strictly', () => {
    assert.equal(
      validateGeoHierarchy({ countries: ['IN'], states: ['Maharashtra'], cities: ['Pune'] }).valid,
      true
    );
    const badState = validateGeoHierarchy({ countries: ['IN'], states: ['Texas'], cities: [] });
    assert.equal(badState.valid, false);
    const badCity = validateGeoHierarchy({ countries: ['IN'], states: ['Maharashtra'], cities: ['Ahmedabad'] });
    assert.equal(badCity.valid, false);
  });

  it('locks individual users to their registered country, state, and city only', () => {
    const user = { countryCode: 'IN', stateProvince: 'Maharashtra', city: 'Pune' };
    assert.equal(
      evaluateIndividualGeoPermission(user, { countries: ['IN'], states: [], cities: [], isWorldwide: false }).allowed,
      true
    );
    assert.equal(
      evaluateIndividualGeoPermission(user, { countries: ['IN'], states: ['Maharashtra'], cities: ['Pune'], isWorldwide: false }).allowed,
      true
    );
    assert.equal(
      evaluateIndividualGeoPermission(user, { countries: ['IN'], states: ['Maharashtra'], cities: ['Mumbai'], isWorldwide: false }).allowed,
      false
    );
    assert.equal(
      evaluateIndividualGeoPermission(user, { countries: ['US'], states: [], cities: [], isWorldwide: false }).allowed,
      false
    );
    assert.equal(
      evaluateIndividualGeoPermission(user, { countries: ['IN'], states: [], cities: [], isWorldwide: true }).allowed,
      false
    );
    assert.equal(
      evaluateIndividualGeoPermission(user, { countries: ['US'], states: [], cities: [], isWorldwide: true }, true).allowed,
      true
    );
  });

  it('blocks Pune-only polls from users in Mumbai or outside India', () => {
    const puneTarget = { countries: ['IN'], states: ['Maharashtra'], cities: ['Pune'], isWorldwide: false };
    assert.equal(
      isUserInGeoTarget({ countryCode: 'IN', stateProvince: 'Maharashtra', city: 'Pune' }, puneTarget).allowed,
      true
    );
    assert.equal(
      isUserInGeoTarget({ countryCode: 'IN', stateProvince: 'Maharashtra', city: 'Mumbai' }, puneTarget).allowed,
      false
    );
    assert.equal(
      isUserInGeoTarget({ countryCode: 'US', stateProvince: 'California', city: 'Los Angeles' }, puneTarget).allowed,
      false
    );
  });

  it('blocks commercial content and promo links on individual accounts', () => {
    const clean = detectCommercialContent({
      title: 'Public transport satisfaction',
      question: 'How reliable is your daily metro commute?',
    });
    assert.equal(clean.flagged, false);

    const promo = detectCommercialContent({
      title: 'Flash sale buy now with 50% off!',
      commercialUrl: 'https://shop.example/deal?ref=abc',
    });
    assert.equal(promo.flagged, true);
    assert.ok(promo.reasons.length >= 2);
  });

  it('computes distinct commercial pricing for Company, Brand, and Advertiser including state/city fees', () => {
    const companyQuote = calculateCompanyPollQuote(
      {
        role: 'company',
        billingCountryCode: 'IN',
        selectedCountries: ['IN'],
        selectedStates: ['Maharashtra', 'Gujarat'],
        selectedCities: ['Pune'],
        isWorldwide: false,
        includeFeatured: true,
        promoCode: 'WEOPINION10',
      },
      DEFAULT_PLATFORM_CONFIG
    );
    const brandQuote = calculateCompanyPollQuote(
      {
        role: 'brand',
        billingCountryCode: 'IN',
        selectedCountries: ['IN'],
        isWorldwide: false,
      },
      DEFAULT_PLATFORM_CONFIG
    );
    assert.ok(brandQuote.subtotalUsd > companyQuote.lineItems[0].amountUsd);
    assert.ok(companyQuote.discountUsd > 0);
    assert.ok(companyQuote.taxUsd > 0);
    assert.equal(
      companyQuote.totalUsd,
      Math.round((companyQuote.subtotalUsd - companyQuote.discountUsd + companyQuote.taxUsd) * 100) / 100
    );
  });

  it('strictly filters out-of-region polls from discovery feed and search results', () => {
    const puneFeed = rankFeedPolls(INITIAL_POLLS, 'IN', [], 'for_you', [], 'All', '', 'Maharashtra', 'Pune');
    assert.ok(puneFeed.some((p) => p.id === 'poll-in-pune-metro'));
    assert.equal(puneFeed.some((p) => p.id === 'poll-us-la-work'), false);

    const mumbaiFeed = rankFeedPolls(INITIAL_POLLS, 'IN', [], 'for_you', [], 'All', '', 'Maharashtra', 'Mumbai');
    assert.equal(mumbaiFeed.some((p) => p.id === 'poll-in-pune-metro'), false);
    assert.ok(mumbaiFeed.some((p) => p.id === 'poll-in-ev'));
  });

  it('applies stronger privacy threshold to combined city × age × gender segments', () => {
    const geoRes = applyGeoPrivacyThreshold(
      [
        { countryCode: 'IN', votes: 120 },
        { countryCode: 'NZ', votes: 3 },
      ],
      5
    );
    assert.equal(geoRes.visible.length, 1);
    assert.equal(geoRes.suppressedVotes, 3);

    const comboRes = applyCombinedPrivacyThreshold(
      [
        { countryCode: 'IN', stateName: 'Maharashtra', cityName: 'Pune', ageGroup: '25-34', gender: 'Woman', votes: 18, leadingOption: 'A' },
        { countryCode: 'IN', stateName: 'Maharashtra', cityName: 'Pune', ageGroup: '55-64', gender: 'Non-binary', votes: 7, leadingOption: 'B' },
      ],
      5,
      2
    );
    assert.equal(comboRes.effectiveThreshold, 10);
    assert.equal(comboRes.visible.length, 1);
    assert.equal(comboRes.suppressedCount, 1);
    assert.equal(comboRes.suppressedVotes, 7);
  });

  it('enforces emergency kill switches and URL safety', () => {
    const punePoll = INITIAL_POLLS.find((p) => p.id === 'poll-in-pune-metro')!;
    const okVote = validateVoteEligibility(DEMO_USER, punePoll, punePoll.options[0].id);
    assert.equal(okVote.eligible, true);

    const pausedVote = validateVoteEligibility(DEMO_USER, punePoll, punePoll.options[0].id, {
      ...DEFAULT_PLATFORM_CONFIG.emergencyControls,
      disableVoting: true,
    });
    assert.equal(pausedVote.eligible, false);

    assert.equal(validateExternalUrl('javascript:alert(1)').valid, false);
    assert.equal(validateExternalUrl('https://weopinion.global/report').valid, true);
  });

  it('requires payment for company/brand/advertiser distribution', () => {
    const companyCheck = evaluateDistributionPermission({
      role: 'company',
      planId: 'PROFESSIONAL',
      registeredCountry: 'IN',
      selectedCountries: ['IN'],
      isWorldwide: false,
      config: DEFAULT_PLATFORM_CONFIG,
    });
    assert.equal(companyCheck.requiresCompanyPayment, true);
  });

  it('enforces strict 7 to 30 day poll duration limits', async () => {
    const { validatePollDuration } = await import('./rules.ts');
    assert.equal(validatePollDuration(6).valid, false);
    assert.equal(validatePollDuration(31).valid, false);
    assert.equal(validatePollDuration(15).valid, false);
    assert.equal(validatePollDuration(7).valid, true);
    assert.equal(validatePollDuration(30).valid, true);
  });

  it('auto-closes polls after their closing date or 30-day hard cap from creation', async () => {
    const { computePollEffectiveStatus } = await import('./rules.ts');
    const created = '2026-12-01T00:00:00Z';
    const overstatedClose = '2027-06-01T00:00:00Z';
    const day29 = new Date('2026-12-30T00:00:00Z').getTime();
    const day31 = new Date('2027-01-01T00:00:00Z').getTime();
    assert.equal(
      computePollEffectiveStatus({ status: 'published', createdAt: created, closesAt: overstatedClose }, day29),
      'published'
    );
    assert.equal(
      computePollEffectiveStatus({ status: 'published', createdAt: created, closesAt: overstatedClose }, day31),
      'closed'
    );
  });

  it('denies PDF/private report export to ordinary visitors while allowing creators, analysts, and admins', async () => {
    const { canDownloadPollReport } = await import('./rules.ts');
    const poll = { creatorId: 'usr-creator' };
    assert.equal(canDownloadPollReport(null, poll).allowed, false);
    assert.equal(
      canDownloadPollReport({ uid: 'usr-visitor', role: 'individual', email: 'v@example.com' }, poll).allowed,
      false
    );
    assert.equal(
      canDownloadPollReport({ uid: 'usr-creator', role: 'individual', email: 'c@example.com' }, poll).allowed,
      true
    );
    assert.equal(
      canDownloadPollReport({ uid: 'usr-admin', role: 'admin', email: 'a@example.com' }, poll).allowed,
      true
    );
    assert.equal(
      canDownloadPollReport(
        { uid: 'usr-analyst', role: 'individual', email: 'analyst@org.com' },
        poll,
        [{ id: 't1', name: 'Analyst', email: 'analyst@org.com', permission: 'analyst', status: 'active' }]
      ).allowed,
      true
    );
  });

  it('builds valid social share URLs and OG preview paths', async () => {
    const { buildShareMetadata } = await import('./rules.ts');
    const meta = buildShareMetadata(INITIAL_POLLS[0], 'https://weopinion.global');
    assert.equal(meta.shareUrl, 'https://weopinion.global/share/poll-in-pune-metro');
    assert.equal(meta.ogImageUrl, 'https://weopinion.global/api/share/og-image/poll-in-pune-metro.svg');
    assert.ok(meta.whatsapp.startsWith('https://wa.me/?text='));
    assert.ok(meta.twitter.startsWith('https://twitter.com/intent/tweet?'));
    assert.ok(meta.linkedin.includes('share-offsite'));
  });
});
