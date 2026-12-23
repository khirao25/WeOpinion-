import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_BADGE_KEYS,
  BADGE_SPECS,
  checkOfficialEmailDomain,
  evaluateOtpAttempt,
  evaluatePasswordStrength,
  getLockedProfileFields,
  resolveAuthorizedBadge,
  routeModerationRisk,
  validateImageMagicBytes,
  validateMinimumAge,
} from './authBadges';

test('defines all 16 distinct verification badge categories with readable labels and colors', () => {
  assert.equal(ALL_BADGE_KEYS.length, 16);
  const labels = new Set(ALL_BADGE_KEYS.map((k) => BADGE_SPECS[k].label));
  assert.equal(labels.size, 16);
  assert.equal(BADGE_SPECS.individual.label, 'Verified Individual');
  assert.equal(BADGE_SPECS.government.label, 'Official Government');
  assert.equal(BADGE_SPECS.ngo.label, 'Verified NGO');
  assert.equal(BADGE_SPECS.advertiser.label, 'Verified Advertiser');
});

test('prevents badge spoofing when account is unverified or pending', () => {
  assert.equal(
    resolveAuthorizedBadge({ role: 'company', verificationStatus: 'pending' }),
    null
  );
  assert.equal(
    resolveAuthorizedBadge({ role: 'individual', verificationStatus: 'unverified' }),
    null
  );
  assert.equal(
    resolveAuthorizedBadge({ role: 'brand', orgSubType: 'government_agency', verificationStatus: 'rejected' }),
    null
  );
});

test('grants distinct badges to verified organizations and linked personnel', () => {
  const gov = resolveAuthorizedBadge({
    role: 'company',
    orgCategoryGroup: 'C_government',
    orgSubType: 'government_agency',
    verificationStatus: 'verified',
  });
  assert.equal(gov?.badge.key, 'government');
  assert.equal(gov?.level, 'official_government');

  const space = resolveAuthorizedBadge({
    role: 'company',
    orgSubType: 'space_tech_company',
    verificationStatus: 'approved',
  });
  assert.equal(space?.badge.key, 'innovation');

  const personnel = resolveAuthorizedBadge({
    role: 'individual',
    verificationStatus: 'verified',
    personnelStatus: 'active',
    affiliatedOrgName: 'Civic Transit Authority',
    affiliatedOrgCategory: 'government',
  });
  assert.equal(personnel?.level, 'verified_personnel');
  assert.ok(personnel?.customLabel.includes('Verified Government Personnel'));
  assert.ok(personnel?.customLabel.includes('Civic Transit Authority'));

  // Revoked personnel loses affiliation badge and reverts cleanly
  const revoked = resolveAuthorizedBadge({
    role: 'individual',
    verificationStatus: 'verified',
    personnelStatus: 'revoked',
    affiliatedOrgName: 'Civic Transit Authority',
    affiliatedOrgCategory: 'government',
  });
  assert.equal(revoked?.level, 'individual_verified');
  assert.equal(revoked?.badge.key, 'individual');
});

test('flags free consumer email domains and checks website domain match', () => {
  const free = checkOfficialEmailDomain('admin@gmail.com', 'https://myorg.org');
  assert.equal(free.isFreeProvider, true);
  assert.equal(free.requiresExceptionReview, true);
  assert.equal(free.matchesWebsiteDomain, false);

  const official = checkOfficialEmailDomain('press@civictransit.gov', 'https://www.civictransit.gov');
  assert.equal(official.isFreeProvider, false);
  assert.equal(official.matchesWebsiteDomain, true);
  assert.equal(official.requiresExceptionReview, false);
});

test('enforces password strength policy and minimum age eligibility', () => {
  assert.equal(evaluatePasswordStrength('abc123').valid, false);
  assert.equal(evaluatePasswordStrength('Strong!Pass2026').valid, true);

  assert.equal(validateMinimumAge('2020-01-01', 13).valid, false);
  assert.equal(validateMinimumAge('1995-05-15', 13).valid, true);
});

test('enforces OTP expiry, attempt limits, and replay protection', () => {
  const now = 1_000_000;
  const baseState = {
    codeHash: 'hash_123456',
    expiresAtMs: now + 60_000,
    resendAvailableAtMs: now + 30_000,
    attemptsUsed: 0,
    maxAttempts: 3,
    verified: false,
  };

  assert.equal(evaluateOtpAttempt({ state: baseState, candidateHash: 'hash_123456', nowMs: now + 1000 }).ok, true);
  assert.equal(evaluateOtpAttempt({ state: baseState, candidateHash: 'hash_123456', nowMs: now + 90_000 }).expired, true);
  assert.equal(
    evaluateOtpAttempt({ state: { ...baseState, attemptsUsed: 2 }, candidateHash: 'wrong', nowMs: now + 1000 }).locked,
    true
  );
  assert.equal(
    evaluateOtpAttempt({ state: { ...baseState, verified: true }, candidateHash: 'hash_123456', nowMs: now + 1000 }).ok,
    false
  );
});

test('routes AI moderation risk scores safely with human oversight', () => {
  assert.equal(routeModerationRisk({ riskScore: 12 }).decision, 'auto_approve');
  assert.equal(routeModerationRisk({ riskScore: 55 }).decision, 'hold_human_review');
  assert.equal(routeModerationRisk({ riskScore: 20, uncertain: true }).requiresHumanReview, true);
  const blocked = routeModerationRisk({ riskScore: 90, prohibitedCategories: ['scam'] });
  assert.equal(blocked.decision, 'block_with_appeal');
  assert.equal(blocked.appealable, true);
});

test('validates real image magic bytes and rejects spoofed/non-image files', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 1]);
  assert.equal(validateImageMagicBytes(png).detectedMime, 'image/png');

  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.equal(validateImageMagicBytes(jpg).detectedMime, 'image/jpeg');

  const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
  assert.equal(validateImageMagicBytes(webp).detectedMime, 'image/webp');

  const spoofedSvg = new Uint8Array([0x3c, 0x73, 0x76, 0x67, 0x20, 0x78, 0x6d, 0x6c, 0x6e, 0x73, 0x3d, 0x22]);
  assert.equal(validateImageMagicBytes(spoofedSvg).valid, false);
});

test('locks email, mobile, and registered country after verification', () => {
  const locked = getLockedProfileFields({
    emailVerified: true,
    phoneVerified: true,
    verificationStatus: 'verified',
  });
  assert.deepEqual(locked, { country: true, email: true, phone: true });

  const unverified = getLockedProfileFields({
    emailVerified: true,
    phoneVerified: false,
    verificationStatus: 'pending',
  });
  assert.deepEqual(unverified, { country: false, email: true, phone: false });
});
