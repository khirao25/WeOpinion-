import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_PLATFORM_CONFIG } from './src/data/plans.ts';
import { validateGeoHierarchy } from './src/data/geography.ts';
import { GLOBAL_CATEGORIES } from './src/data/categories.ts';
import { INITIAL_POLLS } from './src/data/seedData.ts';
import {
  calculateCompanyPollQuote,
  computePollEffectiveStatus,
  detectCommercialContent,
  evaluateIndividualGeoPermission,
  isUserInGeoTarget,
  MAX_POLL_DAYS,
  MIN_POLL_DAYS,
  POLL_ALLOWED_DURATIONS,
  validateExternalUrl,
  validatePollDuration,
} from './src/utils/rules.ts';
import {
  checkOfficialEmailDomain,
  evaluateOtpAttempt,
  evaluatePasswordStrength,
  routeModerationRisk,
  validateImageMagicBytes,
} from './src/utils/authBadges.ts';
import type { EmergencyControls, Poll } from './src/types.ts';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapSvgLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = String(text ?? '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      if (lines.length === maxLines) {
        lines[maxLines - 1] = lines[maxLines - 1].slice(0, Math.max(1, maxChars - 1)) + '…';
        current = '';
        break;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current.length > maxChars ? current.slice(0, maxChars - 1) + '…' : current);
  }
  return lines;
}

// Track known server-side polls for SSR OG previews & expiration sweep
const serverPollsCatalog: Poll[] = [...INITIAL_POLLS];
let lastExpirationSweep = new Date().toISOString();
let lastExpiredIds: string[] = [];

function runUtcExpirationSweep(): { checked: number; expiredIds: string[]; checkedAt: string } {
  const nowMs = Date.now();
  const expiredIds: string[] = [];
  for (const poll of serverPollsCatalog) {
    const eff = computePollEffectiveStatus(poll, nowMs);
    if (eff === 'closed') {
      expiredIds.push(poll.id);
    }
  }
  lastExpirationSweep = new Date(nowMs).toISOString();
  lastExpiredIds = expiredIds;
  return { checked: serverPollsCatalog.length, expiredIds, checkedAt: lastExpirationSweep };
}

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || '',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '8mb' }));

// Baseline security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Simple sliding-window in-memory rate limiter for /api/*
const rateBuckets = new Map<string, number[]>();
app.use('/api', (req, res, next) => {
  const key = req.ip || 'global';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 90;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and retry.' });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  next();
});

// Idempotency store for payment verification (prevent duplicate charges & duplicate publishing)
const verifiedPayments = new Map<string, Record<string, unknown>>();

// Server-side mirrored Super Admin Emergency Controls & audit trail
let serverEmergencyControls: EmergencyControls = {
  ...DEFAULT_PLATFORM_CONFIG.emergencyControls,
};
const serverEmergencyHistory: Array<{
  timestamp: string;
  reason: string;
  actor: string;
  snapshot: EmergencyControls;
}> = [];

function requireGeminiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

// Health & integration readiness flags (never exposes actual secrets)
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brand: 'WEOPINION',
    timestamp: new Date().toISOString(),
    emergencyControls: serverEmergencyControls,
    integrations: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      razorpay: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY),
      emailOtpGateway: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
      smsOtpGateway: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN),
    },
  });
});

// Master Super Admin emergency status & update routes (server-side guard state)
app.get('/api/super-admin/status', (_req, res) => {
  res.json({
    emergencyControls: serverEmergencyControls,
    history: serverEmergencyHistory.slice(0, 20),
    verifiedPaymentsCount: verifiedPayments.size,
  });
});

const emergencyUpdateSchema = z.object({
  actor: z.string().min(1).max(120).default('Master Super Admin'),
  reason: z.string().min(3).max(400),
  controls: z.object({
    disablePollPublishing: z.boolean(),
    disableVoting: z.boolean(),
    pauseCompanyPublishing: z.boolean(),
    pauseAdvertising: z.boolean(),
    suspendPayments: z.boolean(),
    allowIndividualForeignTargeting: z.boolean(),
    restrictedCountries: z.array(z.string().length(2)).max(100),
    restrictedStates: z.array(z.string().max(80)).max(200),
  }),
});

app.post('/api/super-admin/emergency', (req, res) => {
  const parsed = emergencyUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid emergency control payload.', details: parsed.error.flatten() });
    return;
  }
  const now = new Date().toISOString();
  serverEmergencyControls = {
    ...parsed.data.controls,
    lastUpdatedAt: now,
    lastUpdatedBy: parsed.data.actor,
    lastReason: parsed.data.reason,
  };
  serverEmergencyHistory.unshift({
    timestamp: now,
    actor: parsed.data.actor,
    reason: parsed.data.reason,
    snapshot: serverEmergencyControls,
  });
  res.json({ ok: true, emergencyControls: serverEmergencyControls });
});

// Server-side strict geographic + commercial-content enforcement endpoint
const validateAccessSchema = z.object({
  action: z.enum(['publish', 'view', 'vote']),
  role: z.enum(['individual', 'company', 'brand', 'advertiser', 'admin']).default('individual'),
  userLocation: z.object({
    countryCode: z.string().length(2),
    stateProvince: z.string().max(80).optional(),
    city: z.string().max(80).optional(),
  }),
  geoTarget: z.object({
    countries: z.array(z.string().length(2)).max(50),
    states: z.array(z.string().max(80)).max(100).default([]),
    cities: z.array(z.string().max(80)).max(200).default([]),
    isWorldwide: z.boolean().default(false),
  }),
  title: z.string().max(300).optional(),
  question: z.string().max(600).optional(),
  description: z.string().max(2000).optional(),
  durationDays: z.number().optional(),
  hasCommercialLink: z.boolean().optional(),
  commercialUrl: z.string().max(1000).optional(),
});

app.post('/api/polls/validate-access', (req, res) => {
  const parsed = validateAccessSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ allowed: false, error: 'Invalid access validation payload.' });
    return;
  }
  const d = parsed.data;

  if (d.action === 'vote') {
    if (serverEmergencyControls.disableVoting) {
      res.status(403).json({ allowed: false, reason: 'Voting is temporarily paused platform-wide.' });
      return;
    }
    const geoRes = isUserInGeoTarget(d.userLocation, d.geoTarget, serverEmergencyControls);
    if (!geoRes.allowed) {
      res.status(403).json(geoRes);
      return;
    }
    res.json({ allowed: true });
    return;
  }

  if (d.action === 'view') {
    const geoRes = isUserInGeoTarget(d.userLocation, d.geoTarget, serverEmergencyControls);
    if (!geoRes.allowed) {
      res.status(403).json(geoRes);
      return;
    }
    res.json({ allowed: true });
    return;
  }

  // action === 'publish'
  if (serverEmergencyControls.disablePollPublishing) {
    res.status(403).json({ allowed: false, reason: 'Poll publishing is temporarily disabled by Master Super Admin.' });
    return;
  }
  if (
    (d.role === 'company' || d.role === 'brand' || d.role === 'advertiser') &&
    serverEmergencyControls.pauseCompanyPublishing
  ) {
    res.status(403).json({ allowed: false, reason: 'Commercial poll publishing is temporarily paused.' });
    return;
  }
  const hierarchy = validateGeoHierarchy(d.geoTarget);
  if (!hierarchy.valid) {
    res.status(400).json({ allowed: false, reason: hierarchy.errors[0], errors: hierarchy.errors });
    return;
  }
  if (d.durationDays !== undefined) {
    const durCheck = validatePollDuration(d.durationDays, POLL_ALLOWED_DURATIONS);
    if (!durCheck.valid) {
      res.status(400).json({ allowed: false, reason: durCheck.reason, minDays: MIN_POLL_DAYS, maxDays: MAX_POLL_DAYS });
      return;
    }
  }
  if (d.role === 'individual') {
    const indCheck = evaluateIndividualGeoPermission(
      {
        countryCode: d.userLocation.countryCode,
        stateProvince: d.userLocation.stateProvince ?? '',
        city: d.userLocation.city ?? '',
      },
      d.geoTarget,
      serverEmergencyControls.allowIndividualForeignTargeting
    );
    if (!indCheck.allowed) {
      res.status(403).json({ allowed: false, reason: indCheck.reason });
      return;
    }
    const commCheck = detectCommercialContent({
      title: d.title,
      question: d.question,
      description: d.description,
      hasCommercialLink: d.hasCommercialLink,
      commercialUrl: d.commercialUrl,
    });
    if (commCheck.flagged) {
      res.status(403).json({
        allowed: false,
        commercialViolation: true,
        reason: `Commercial content is prohibited on Individual accounts: ${commCheck.reasons.join(' • ')}`,
      });
      return;
    }
  }
  res.json({ allowed: true });
});

// Server-side UTC poll expiration status check endpoint
app.get('/api/polls/check-expiration', (_req, res) => {
  const result = runUtcExpirationSweep();
  res.json({
    ok: true,
    minDays: MIN_POLL_DAYS,
    maxDays: MAX_POLL_DAYS,
    allowedDurations: POLL_ALLOWED_DURATIONS,
    ...result,
  });
});

// Dynamic OpenGraph SVG preview card preserving authentic WEOPINION poll appearance
app.get('/api/share/og-image/:pollId.svg', (req, res) => {
  const pollId = req.params.pollId;
  const poll = serverPollsCatalog.find((p) => p.id === pollId);
  if (!poll) {
    res.status(404).send('Poll not found');
    return;
  }
  const effectiveStatus = computePollEffectiveStatus(poll);
  const titleLines = wrapSvgLines(poll.title, 38, 2);
  const questionLines = wrapSvgLines(poll.question, 62, 2);
  const topOption = [...poll.options].sort((a, b) => b.votes - a.votes)[0];
  const topPct = poll.totalVotes > 0 && topOption ? Math.round((topOption.votes / poll.totalVotes) * 100) : 0;
  const closesDate = new Date(poll.closesAt).toISOString().slice(0, 10);
  const statusLabel = effectiveStatus === 'closed' ? 'CLOSED' : 'LIVE POLL';
  const statusColor = effectiveStatus === 'closed' ? '#94A3B8' : '#22D3EE';

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1200" y2="630" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#060E1F"/>
      <stop offset="55%" stop-color="#0B1E42"/>
      <stop offset="100%" stop-color="#0F2A5E"/>
    </linearGradient>
    <linearGradient id="bar" x1="0" y1="0" x2="800" y2="0" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#06B6D4"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1090" cy="110" r="210" fill="#2563EB" fill-opacity="0.14"/>
  <circle cx="120" cy="590" r="190" fill="#06B6D4" fill-opacity="0.10"/>
  <rect x="44" y="40" width="1112" height="550" rx="28" fill="#08132B" fill-opacity="0.82" stroke="#1E3A8A" stroke-opacity="0.7" stroke-width="2"/>
  <!-- Brand Mark v2 -->
  <g transform="translate(88, 84)">
    <rect width="54" height="54" rx="14" fill="#060E1F" stroke="#2563EB" stroke-opacity="0.7" stroke-width="1.5"/>
    <path d="M12 19L19 36L27 24L35 36L42 19" stroke="#38BDF8" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="16.5" cy="13" r="3" fill="#38BDF8"/>
    <circle cx="37.5" cy="13" r="3" fill="#60A5FA"/>
    <circle cx="27" cy="13" r="2.6" fill="#F59E0B"/>
    <path d="M14 41.5C18 44.5 22.5 46 27 46C31.5 46 36 44.5 40 41.5" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="2" stroke-linecap="round"/>
  </g>
  <text x="160" y="109" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="28" font-weight="800" letter-spacing="0.5">WEOPINION</text>
  <text x="160" y="133" fill="#93C5FD" font-family="DM Sans, Arial, sans-serif" font-size="14" font-weight="500">Real People. Verified Opinions. Live Insights.</text>
  <!-- Status & Category -->
  <rect x="920" y="92" width="188" height="36" rx="18" fill="#0F2A5E" stroke="${statusColor}" stroke-opacity="0.7"/>
  <circle cx="945" cy="110" r="5" fill="${statusColor}"/>
  <text x="961" y="115" fill="#F8FAFC" font-family="DM Sans, Arial, sans-serif" font-size="14" font-weight="700" letter-spacing="1">${escapeHtml(statusLabel)}</text>
  <!-- Category -->
  <text x="88" y="192" fill="#38BDF8" font-family="DM Sans, Arial, sans-serif" font-size="16" font-weight="700">${escapeHtml(poll.category.toUpperCase())}  ·  ${escapeHtml(poll.isWorldwide ? 'WORLDWIDE' : poll.distributionCountries.join(', '))}</text>
  <!-- Title -->
  ${titleLines.map((line, i) => `<text x="88" y="${248 + i * 50}" fill="#FFFFFF" font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="42" font-weight="800">${escapeHtml(line)}</text>`).join('\n  ')}
  <!-- Question -->
  ${questionLines.map((line, i) => `<text x="88" y="${352 + i * 32}" fill="#CBD5E1" font-family="DM Sans, Arial, sans-serif" font-size="23" font-weight="400">${escapeHtml(line)}</text>`).join('\n  ')}
  <!-- Leading Option Preview Bar -->
  <rect x="88" y="428" width="1020" height="66" rx="14" fill="#0F1F44" stroke="#1E3A8A" stroke-opacity="0.8"/>
  <rect x="88" y="428" width="${Math.max(120, Math.round((topPct / 100) * 1020))}" height="66" rx="14" fill="url(#bar)" fill-opacity="0.28"/>
  <text x="114" y="468" fill="#FFFFFF" font-family="DM Sans, Arial, sans-serif" font-size="21" font-weight="600">${escapeHtml(topOption ? topOption.label.slice(0, 54) : 'Live Poll Options')}</text>
  <text x="1082" y="468" text-anchor="end" fill="#38BDF8" font-family="JetBrains Mono, monospace" font-size="24" font-weight="700">${topPct}%</text>
  <!-- Footer -->
  <text x="88" y="544" fill="#94A3B8" font-family="DM Sans, Arial, sans-serif" font-size="18">By <tspan fill="#FFFFFF" font-weight="600">${escapeHtml(poll.creatorName)}</tspan>  ·  ${poll.totalVotes.toLocaleString('en-US')} verified votes  ·  Closes ${escapeHtml(closesDate)}</text>
  <text x="1108" y="544" text-anchor="end" fill="#38BDF8" font-family="DM Sans, Arial, sans-serif" font-size="18" font-weight="700">Vote Now →</text>
</svg>`;

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=300');
  res.send(svg);
});

// Server-rendered social sharing endpoint with OpenGraph + Twitter Card metadata
app.get('/share/:pollId', (req, res) => {
  const pollId = req.params.pollId;
  const poll = serverPollsCatalog.find((p) => p.id === pollId);
  const origin = process.env.APP_URL?.replace(/\/+$/, '') || `${req.protocol}://${req.get('host')}`;
  if (!poll) {
    res.redirect(302, '/');
    return;
  }
  const canonicalUrl = `${origin}/?poll=${encodeURIComponent(poll.id)}`;
  const shareUrl = `${origin}/share/${encodeURIComponent(poll.id)}`;
  const ogImage = `${origin}/api/share/og-image/${encodeURIComponent(poll.id)}.svg`;
  const title = `${poll.title} | WEOPINION`;
  const description = `${poll.question} — ${poll.totalVotes.toLocaleString('en-US')} votes on WEOPINION. Cast your verified opinion.`;

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
  <meta property="og:site_name" content="WEOPINION" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(shareUrl)}" />
  <meta property="og:image" content="${escapeHtml(ogImage)}" />
  <meta property="og:image:type" content="image/svg+xml" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(ogImage)}" />
  <meta http-equiv="refresh" content="0;url=${escapeHtml(canonicalUrl)}" />
</head>
<body style="margin:0;background:#060E1F;color:#fff;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;padding:24px;">
  <div style="max-width:640px;text-align:center;">
    <img src="${escapeHtml(ogImage)}" alt="${escapeHtml(poll.title)}" style="width:100%;border-radius:16px;border:1px solid #1E3A8A;" />
    <h1 style="font-size:22px;margin:20px 0 8px;">${escapeHtml(poll.title)}</h1>
    <p style="color:#94A3B8;margin:0 0 20px;">${escapeHtml(poll.question)}</p>
    <a href="${escapeHtml(canonicalUrl)}" style="display:inline-block;padding:12px 24px;border-radius:10px;background:#2563EB;color:#fff;text-decoration:none;font-weight:700;">Open &amp; Vote on WEOPINION →</a>
  </div>
</body>
</html>`;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

// Server-side URL safety validation
const urlSchema = z.object({ url: z.string().min(1).max(2000) });
app.post('/api/urls/validate', (req, res) => {
  const parsed = urlSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, error: 'Please provide a valid URL string.' });
    return;
  }
  const result = validateExternalUrl(parsed.data.url);
  if (!result.valid) {
    res.status(400).json(result);
    return;
  }
  res.json(result);
});

// Server-authoritative commercial poll quote (Company / Brand / Advertiser + Country/State/City)
const quoteSchema = z.object({
  role: z.enum(['individual', 'company', 'brand', 'advertiser', 'admin']).default('company'),
  billingCountryCode: z.string().length(2).default('IN'),
  selectedCountries: z.array(z.string().length(2)).max(50).default([]),
  selectedStates: z.array(z.string().max(80)).max(100).optional(),
  selectedCities: z.array(z.string().max(80)).max(200).optional(),
  isWorldwide: z.boolean().default(false),
  durationDays: z.number().int().min(1).max(365).optional(),
  includeFeatured: z.boolean().optional(),
  includeExtendedDuration: z.boolean().optional(),
  includeAdvancedAnalytics: z.boolean().optional(),
  includeAiReport: z.boolean().optional(),
  promoCode: z.string().max(40).optional(),
});

app.post('/api/payments/quote', (req, res) => {
  const parsed = quoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pricing quote payload.', details: parsed.error.flatten() });
    return;
  }
  const hierarchy = validateGeoHierarchy({
    countries: parsed.data.selectedCountries,
    states: parsed.data.selectedStates,
    cities: parsed.data.selectedCities,
    isWorldwide: parsed.data.isWorldwide,
  });
  if (!hierarchy.valid) {
    res.status(400).json({ error: hierarchy.errors[0], details: hierarchy.errors });
    return;
  }
  const quote = calculateCompanyPollQuote(parsed.data, DEFAULT_PLATFORM_CONFIG);
  res.json({ quote, mode: process.env.RAZORPAY_KEY_ID || process.env.STRIPE_SECRET_KEY ? 'live' : 'sandbox' });
});

// Idempotent payment verification (supports live gateway webhook verification when keys are configured)
const verifyPaymentSchema = z.object({
  idempotencyKey: z.string().min(8).max(128),
  gateway: z.enum(['razorpay', 'stripe', 'sandbox']),
  role: z.enum(['individual', 'company', 'brand', 'advertiser', 'admin']).default('company'),
  type: z.enum(['subscription', 'company_poll', 'worldwide_upgrade', 'ad_campaign']),
  referenceTitle: z.string().min(1).max(200),
  billingCountryCode: z.string().length(2).default('IN'),
  selectedCountries: z.array(z.string().length(2)).max(50).default([]),
  selectedStates: z.array(z.string().max(80)).max(100).optional(),
  selectedCities: z.array(z.string().max(80)).max(200).optional(),
  isWorldwide: z.boolean().default(false),
  durationDays: z.number().int().min(1).max(365).optional(),
  includeFeatured: z.boolean().optional(),
  includeExtendedDuration: z.boolean().optional(),
  includeAdvancedAnalytics: z.boolean().optional(),
  includeAiReport: z.boolean().optional(),
  promoCode: z.string().max(40).optional(),
  expectedTotalUsd: z.number().nonnegative().optional(),
  signature: z.string().optional(),
  orderId: z.string().optional(),
  paymentId: z.string().optional(),
});

app.post('/api/payments/verify', (req, res) => {
  if (serverEmergencyControls.suspendPayments) {
    res.status(503).json({ error: 'Payments are temporarily suspended by platform administration.' });
    return;
  }
  const parsed = verifyPaymentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payment verification request.' });
    return;
  }
  const data = parsed.data;

  // Enforce idempotency to prevent duplicate charging / double publication
  const existing = verifiedPayments.get(data.idempotencyKey);
  if (existing) {
    res.json({ ...existing, idempotentReplay: true });
    return;
  }

  // Recompute authoritative total on the server
  const quote =
    data.type === 'company_poll'
      ? calculateCompanyPollQuote(
          {
            role: data.role,
            billingCountryCode: data.billingCountryCode,
            selectedCountries: data.selectedCountries,
            selectedStates: data.selectedStates,
            selectedCities: data.selectedCities,
            isWorldwide: data.isWorldwide,
            durationDays: data.durationDays,
            includeFeatured: data.includeFeatured,
            includeExtendedDuration: data.includeExtendedDuration,
            includeAdvancedAnalytics: data.includeAdvancedAnalytics,
            includeAiReport: data.includeAiReport,
            promoCode: data.promoCode,
          },
          DEFAULT_PLATFORM_CONFIG
        )
      : {
          currency: 'USD',
          lineItems: [{ label: data.referenceTitle, amountUsd: data.expectedTotalUsd ?? 9 }],
          subtotalUsd: data.expectedTotalUsd ?? 9,
          discountUsd: 0,
          taxLabel: 'Tax',
          taxRate: 0,
          taxUsd: 0,
          totalUsd: data.expectedTotalUsd ?? 9,
        };

  if (data.gateway === 'razorpay' && process.env.RAZORPAY_KEY_SECRET) {
    if (!data.orderId || !data.paymentId || !data.signature) {
      res.status(400).json({ error: 'Missing Razorpay signature fields.' });
      return;
    }
    const hmac = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${data.orderId}|${data.paymentId}`)
      .digest('hex');
    if (hmac !== data.signature) {
      res.status(403).json({ error: 'Payment signature verification failed.' });
      return;
    }
  } else if (data.gateway === 'stripe' && !process.env.STRIPE_SECRET_KEY) {
    res.status(400).json({
      error: 'Live Stripe credentials are not configured. Use sandbox checkout for testing or add STRIPE_SECRET_KEY.',
    });
    return;
  } else if (data.gateway === 'razorpay' && !process.env.RAZORPAY_KEY_SECRET) {
    res.status(400).json({
      error: 'Live Razorpay credentials are not configured. Use sandbox checkout for testing or add RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET.',
    });
    return;
  }

  const invoiceNumber = `WEO-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`;
  const receipt = {
    verified: true,
    status: data.gateway === 'sandbox' ? 'sandbox_verified' : 'verified',
    invoiceNumber,
    transactionId: `txn_${crypto.randomBytes(8).toString('hex')}`,
    quote,
    gateway: data.gateway,
    verifiedAt: new Date().toISOString(),
  };
  verifiedPayments.set(data.idempotencyKey, receipt);
  res.json(receipt);
});

// ========================
// GEMINI AI ROUTES (v1 Interactions API, gemini-helium)
// ========================

const pollGenSchema = z.object({
  topic: z.string().min(3).max(500),
  country: z.string().max(80).default('Global'),
  language: z.string().max(40).default('English'),
  optionCount: z.number().int().min(2).max(8).default(4),
});

app.post('/api/ai/poll-generator', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = pollGenSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a topic between 3 and 500 characters.' });
    return;
  }
  const { topic, country, language, optionCount } = parsed.data;
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Create a neutral, unbiased public opinion poll about: "${topic}". Target region: ${country}. Language: ${language}. Provide exactly ${optionCount} balanced, non-leading answer options.`,
      system_instruction:
        'You are WEOPINION AI Poll Architect. Produce impartial, clear, neutral polling questions with balanced answer choices. Avoid leading language, bias, or fabrication.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            question: { type: 'string' },
            description: { type: 'string' },
            category: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            options: { type: 'array', items: { type: 'string' } },
            suggestedDurationDays: { type: 'integer' },
            suggestedAudience: { type: 'string' },
          },
          required: ['title', 'question', 'description', 'category', 'hashtags', 'options', 'suggestedDurationDays', 'suggestedAudience'],
        },
      },
    });
    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({ error: 'Empty AI response received.' });
      return;
    }
    res.json({ result: JSON.parse(text) });
  } catch (err) {
    console.error('AI Poll Generator error:', err);
    res.status(502).json({ error: 'Failed to generate poll. Check Gemini API configuration.' });
  }
});

const postGenSchema = z.object({
  topic: z.string().min(3).max(600),
  tone: z.string().max(40).default('Executive'),
  language: z.string().max(40).default('English'),
});

app.post('/api/ai/post-creator', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = postGenSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid post topic.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Draft a WEOPINION community post about: "${parsed.data.topic}". Tone: ${parsed.data.tone}. Language: ${parsed.data.language}.`,
      system_instruction: 'You are WEOPINION AI Post Creator. Write clear, grounded, non-sensational opinion posts.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            caption: { type: 'string' },
            category: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            imagePromptSuggestion: { type: 'string' },
          },
          required: ['title', 'caption', 'category', 'hashtags', 'imagePromptSuggestion'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('AI Post Creator error:', err);
    res.status(502).json({ error: 'Failed to generate post content.' });
  }
});

const writingSchema = z.object({
  text: z.string().min(2).max(3000),
  action: z.enum(['grammar', 'shorten', 'expand', 'neutral', 'executive', 'translate']),
  targetLanguage: z.string().max(40).optional(),
});

app.post('/api/ai/writing-assistant', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = writingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide valid text and editing action.' });
    return;
  }
  const instructionMap: Record<string, string> = {
    grammar: 'Fix grammar, spelling, and punctuation while preserving the original meaning.',
    shorten: 'Shorten concisely to roughly half the length while preserving key points.',
    expand: 'Expand thoughtfully with neutral supporting context.',
    neutral: 'Rewrite in a completely balanced, impartial tone suitable for verified polling.',
    executive: 'Rewrite in crisp executive research prose.',
    translate: `Translate accurately into ${parsed.data.targetLanguage || 'Spanish'}.`,
  };
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `${instructionMap[parsed.data.action]}\n\nText:\n${parsed.data.text}`,
      system_instruction: 'Return only the improved text without preamble or markdown quotes.',
      store: false,
    });
    res.json({ result: interaction.output_text?.trim() || '' });
  } catch (err) {
    console.error('AI Writing error:', err);
    res.status(502).json({ error: 'Writing assistant failed.' });
  }
});

const intelligenceSchema = z.object({
  title: z.string().max(300),
  question: z.string().max(600),
  totalVotes: z.number().int().nonnegative(),
  views: z.number().int().nonnegative(),
  likes: z.number().int().nonnegative(),
  options: z.array(z.object({ label: z.string(), votes: z.number().int().nonnegative() })),
  geoStats: z.array(z.object({ countryCode: z.string(), votes: z.number().int().nonnegative() })).default([]),
  comments: z.array(z.string()).default([]),
});

app.post('/api/ai/opinion-intelligence', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = intelligenceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid poll analytics payload.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Analyze this WEOPINION poll strictly using the provided figures. Do NOT fabricate numbers. Clearly separate verified votes (${parsed.data.totalVotes}) from engagement (${parsed.data.views} views, ${parsed.data.likes} likes, ${parsed.data.comments.length} comments). Include a clear non-representativeness disclaimer.\n\nData:\n${JSON.stringify(parsed.data)}`,
      system_instruction: 'You are WEOPINION Opinion Intelligence Analyst. Never invent statistics. Always distinguish verified votes from clicks/views/comments.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            executiveSummary: { type: 'string' },
            optionComparison: { type: 'string' },
            commentSentiment: { type: 'string' },
            keyThemes: { type: 'array', items: { type: 'string' } },
            geographicObservation: { type: 'string' },
            recommendations: { type: 'array', items: { type: 'string' } },
            methodologyNote: { type: 'string' },
          },
          required: ['executiveSummary', 'optionComparison', 'commentSentiment', 'keyThemes', 'geographicObservation', 'recommendations', 'methodologyNote'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('AI Intelligence error:', err);
    res.status(502).json({ error: 'Failed to generate AI opinion intelligence.' });
  }
});

const adSchema = z.object({
  product: z.string().min(3).max(500),
  audience: z.string().max(200).default('Global consumers'),
  ctaLabel: z.string().max(40).default('Learn More'),
});

app.post('/api/ai/ad-assistant', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = adSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid product or campaign description.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Create compliant, transparent advertising copy for: "${parsed.data.product}". Target audience: ${parsed.data.audience}. CTA: ${parsed.data.ctaLabel}. Must not make misleading claims or imply vote manipulation.`,
      system_instruction: 'You are WEOPINION Advertising Assistant. All copy must be truthful, transparent, and compliant with sponsored disclosure standards.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            headline: { type: 'string' },
            slogan: { type: 'string' },
            adDescription: { type: 'string' },
            variations: { type: 'array', items: { type: 'string' } },
          },
          required: ['headline', 'slogan', 'adDescription', 'variations'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('AI Ad Assistant error:', err);
    res.status(502).json({ error: 'Failed to generate ad copy.' });
  }
});

const modSchema = z.object({
  content: z.string().min(2).max(2000),
  contentType: z.enum(['poll', 'comment', 'ad', 'url']).default('poll'),
});

app.post('/api/ai/moderation-check', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = modSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide valid content to review.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Assess this ${parsed.data.contentType} for spam, abuse, scam, impersonation, harassment, or phishing risk. Remember: AI risk scoring NEVER permanently bans users automatically; human review is required.\n\nContent:\n${parsed.data.content}`,
      system_instruction: 'Return objective moderation risk scoring with human-review recommendation.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            riskScore: { type: 'integer' },
            flags: { type: 'array', items: { type: 'string' } },
            recommendation: { type: 'string' },
            rationale: { type: 'string' },
          },
          required: ['riskScore', 'flags', 'recommendation', 'rationale'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('AI Moderation error:', err);
    res.status(502).json({ error: 'Moderation check failed.' });
  }
});

app.post('/api/ai/image-generator', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 600) : '';
  if (!prompt) {
    res.status(400).json({ error: 'Provide an image prompt.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-3.1-flash-lite-image',
      input: prompt,
      store: false,
      response_format: { type: 'image' },
    });
    const img = interaction.output_image;
    if (!img?.data) {
      res.status(502).json({ error: 'No image data returned. Ensure a billing-enabled API key is attached for image generation.' });
      return;
    }
    res.json({
      mimeType: img.mime_type || 'image/png',
      dataUrl: `data:${img.mime_type || 'image/png'};base64,${img.data}`,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('paid') ? 402 : 502;
    res.status(status).json({
      error:
        status === 402
          ? 'Image generation requires a billing-enabled Gemini API key in Settings > Secrets.'
          : 'Image generation request failed. Please verify your Gemini API key configuration.',
    });
  }
});

const translateSchema = z.object({
  title: z.string().max(300),
  question: z.string().max(800),
  description: z.string().max(2000).default(''),
  options: z.array(z.object({ id: z.string(), label: z.string() })).max(12).default([]),
  targetLanguageName: z.string().min(2).max(60),
  targetLangCode: z.string().min(2).max(15),
});

app.post('/api/ai/translate', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = translateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid translation request payload.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Translate this poll accurately into ${parsed.data.targetLanguageName} (${parsed.data.targetLangCode}). Preserve original meaning and neutrality. Do not add commentary.\n\nSource JSON:\n${JSON.stringify({
        title: parsed.data.title,
        question: parsed.data.question,
        description: parsed.data.description,
        options: parsed.data.options,
      })}`,
      system_instruction: 'You are WEOPINION multilingual translator. Return valid JSON preserving option ids.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            question: { type: 'string' },
            description: { type: 'string' },
            options: {
              type: 'array',
              items: {
                type: 'object',
                properties: { id: { type: 'string' }, label: { type: 'string' } },
                required: ['id', 'label'],
              },
            },
          },
          required: ['title', 'question', 'description', 'options'],
        },
      },
    });
    res.json({
      langCode: parsed.data.targetLangCode,
      translatedAt: new Date().toISOString(),
      source: 'ai_assisted',
      result: JSON.parse(interaction.output_text?.trim() || '{}'),
    });
  } catch (err) {
    console.error('AI Translate error:', err);
    res.status(502).json({ error: 'Translation failed. Check Gemini API configuration.' });
  }
});

const categorySuggestSchema = z.object({
  title: z.string().min(3).max(300),
  question: z.string().max(600).default(''),
});

app.post('/api/ai/category-suggest', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = categorySuggestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid poll title to suggest a category.' });
    return;
  }
  const catNames = GLOBAL_CATEGORIES.map((c) => c.name);
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Select the single best category and up to 3 relevant tags for this poll strictly from this list:\n${catNames.join(' | ')}\n\nTitle: ${parsed.data.title}\nQuestion: ${parsed.data.question}`,
      system_instruction: 'Return JSON choosing category strictly from the provided taxonomy list.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            category: { type: 'string' },
            hashtags: { type: 'array', items: { type: 'string' } },
            biasWarning: { type: 'string' },
          },
          required: ['category', 'hashtags', 'biasWarning'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('AI Category Suggest error:', err);
    res.status(502).json({ error: 'Category suggestion failed.' });
  }
});

const commentAssistSchema = z.object({
  comment: z.string().min(2).max(1200),
});

app.post('/api/ai/comment-assist', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = commentAssistSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid comment draft.' });
    return;
  }
  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Review this user comment draft for clarity, grammar, respectfulness, and constructive tone. Never auto-publish.\n\nDraft: ${parsed.data.comment}`,
      system_instruction: 'Return JSON with improvedComment, toxicityFlag (boolean), and note.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            improvedComment: { type: 'string' },
            toxicityFlag: { type: 'boolean' },
            note: { type: 'string' },
          },
          required: ['improvedComment', 'toxicityFlag', 'note'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('AI Comment Assist error:', err);
    res.status(502).json({ error: 'Comment assistant failed.' });
  }
});

// =========================================================================
// AUTHENTICATION, OTP, PASSWORD RECOVERY, IMAGE VALIDATION & AI MODERATION
// =========================================================================
const OTP_HMAC_SECRET = process.env.OTP_HMAC_SECRET || crypto.randomBytes(32).toString('hex');
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 30 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_WINDOW_MS = 15 * 60 * 1000;
const OTP_MAX_SENDS_PER_WINDOW = 5;

interface OtpChallengeRecord {
  id: string;
  target: string;
  channel: 'email' | 'sms';
  purpose: 'registration' | 'org_verification' | 'password_reset' | 'contact_change' | 'login_step_up';
  codeHash: string;
  expiresAtMs: number;
  resendAvailableAtMs: number;
  attemptsUsed: number;
  maxAttempts: number;
  verified: boolean;
}

const otpChallenges = new Map<string, OtpChallengeRecord>();
const otpSendHistory = new Map<string, number[]>();

function hashOtp(challengeId: string, code: string): string {
  return crypto.createHmac('sha256', OTP_HMAC_SECRET).update(`${challengeId}:${code}`).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const otpSendSchema = z.object({
  target: z.string().trim().min(5).max(160),
  channel: z.enum(['email', 'sms']),
  purpose: z.enum(['registration', 'org_verification', 'password_reset', 'contact_change', 'login_step_up']),
});

app.post('/api/auth/otp/send', (req, res) => {
  const parsed = otpSendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a valid email address or mobile number.' });
    return;
  }
  const { channel, purpose } = parsed.data;
  const target = parsed.data.target.toLowerCase();
  if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (channel === 'sms' && target.replace(/\D/g, '').length < 7) {
    res.status(400).json({ error: 'Enter a valid mobile number with country code.' });
    return;
  }

  const nowMs = Date.now();
  const bucketKey = `${channel}:${purpose}:${target}`;
  const recentSends = (otpSendHistory.get(bucketKey) || []).filter((t) => nowMs - t < OTP_WINDOW_MS);

  const lastSend = recentSends[recentSends.length - 1];
  if (lastSend && nowMs - lastSend < OTP_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_COOLDOWN_MS - (nowMs - lastSend)) / 1000);
    res.status(429).json({
      error: `Please wait ${waitSec}s before requesting another code.`,
      retryAfterSeconds: waitSec,
    });
    return;
  }
  if (recentSends.length >= OTP_MAX_SENDS_PER_WINDOW) {
    res.status(429).json({
      error: 'Maximum OTP requests reached for this window. Please try again in 15 minutes.',
    });
    return;
  }

  const challengeId = `otp_${crypto.randomBytes(12).toString('hex')}`;
  const code = String(crypto.randomInt(100000, 999999));
  const record: OtpChallengeRecord = {
    id: challengeId,
    target,
    channel,
    purpose,
    codeHash: hashOtp(challengeId, code),
    expiresAtMs: nowMs + OTP_TTL_MS,
    resendAvailableAtMs: nowMs + OTP_COOLDOWN_MS,
    attemptsUsed: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    verified: false,
  };
  otpChallenges.set(challengeId, record);
  recentSends.push(nowMs);
  otpSendHistory.set(bucketKey, recentSends);

  const liveGatewayReady =
    channel === 'email'
      ? Boolean(process.env.SMTP_HOST && process.env.SMTP_USER)
      : Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN);

  res.json({
    challengeId,
    channel,
    expiresInSeconds: OTP_TTL_MS / 1000,
    resendCooldownSeconds: OTP_COOLDOWN_MS / 1000,
    deliveryMode: liveGatewayReady ? 'live_gateway' : 'preview_sandbox',
    message: liveGatewayReady
      ? `Verification code sent via ${channel === 'email' ? 'Email' : 'SMS'}.`
      : `Preview OTP issued (configure ${channel === 'email' ? 'SMTP' : 'Twilio/SMS'} secrets for live delivery).`,
    // Exposed strictly in non-production preview when external SMTP/SMS gateway is unset
    previewDeliveryCode:
      process.env.NODE_ENV !== 'production' && !liveGatewayReady ? code : undefined,
  });
});

const otpVerifySchema = z.object({
  challengeId: z.string().min(8).max(80),
  code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit verification code.'),
});

app.post('/api/auth/otp/verify', (req, res) => {
  const parsed = otpVerifySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ verified: false, error: 'Enter a valid 6-digit verification code.' });
    return;
  }
  const record = otpChallenges.get(parsed.data.challengeId);
  if (!record) {
    res.status(404).json({ verified: false, error: 'Verification session not found or expired.' });
    return;
  }
  const candidateHash = hashOtp(record.id, parsed.data.code);
  const hashMatches = safeEqualHex(record.codeHash, candidateHash);
  const decision = evaluateOtpAttempt({
    state: record,
    candidateHash: hashMatches ? record.codeHash : 'mismatch',
    nowMs: Date.now(),
  });
  if (!decision.ok) {
    if (!decision.expired && !record.verified) {
      record.attemptsUsed += 1;
    }
    res.status(decision.locked ? 423 : 400).json({
      verified: false,
      expired: decision.expired,
      locked: decision.locked,
      attemptsRemaining: decision.attemptsRemaining,
      error: decision.reason,
    });
    return;
  }
  record.verified = true;
  res.json({
    verified: true,
    channel: record.channel,
    target: record.target,
    purpose: record.purpose,
    verifiedAt: new Date().toISOString(),
  });
});

// Non-enumerating Forgot Password flow
const resetReqSchema = z.object({
  identifier: z.string().trim().min(5).max(160),
});

app.post('/api/auth/password-reset/request', (req, res) => {
  const parsed = resetReqSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  const target = parsed.data.identifier.toLowerCase();
  const nowMs = Date.now();
  const challengeId = `rst_${crypto.randomBytes(12).toString('hex')}`;
  const code = String(crypto.randomInt(100000, 999999));
  otpChallenges.set(challengeId, {
    id: challengeId,
    target,
    channel: 'email',
    purpose: 'password_reset',
    codeHash: hashOtp(challengeId, code),
    expiresAtMs: nowMs + 15 * 60 * 1000,
    resendAvailableAtMs: nowMs + OTP_COOLDOWN_MS,
    attemptsUsed: 0,
    maxAttempts: OTP_MAX_ATTEMPTS,
    verified: false,
  });
  const liveReady = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);
  // Deliberately identical message regardless of whether account exists (prevents account enumeration)
  res.json({
    challengeId,
    expiresInSeconds: 900,
    message:
      'If an eligible verified account matches that identifier, password recovery instructions have been sent.',
    deliveryMode: liveReady ? 'live_gateway' : 'preview_sandbox',
    previewDeliveryCode: process.env.NODE_ENV !== 'production' && !liveReady ? code : undefined,
  });
});

const resetConfirmSchema = z.object({
  challengeId: z.string().min(8).max(80),
  code: z.string().trim().regex(/^\d{6}$/),
  newPassword: z.string().min(8).max(128),
});

app.post('/api/auth/password-reset/confirm', (req, res) => {
  const parsed = resetConfirmSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ ok: false, error: 'Provide the 6-digit recovery code and a valid new password.' });
    return;
  }
  const strength = evaluatePasswordStrength(parsed.data.newPassword);
  if (!strength.valid) {
    res.status(400).json({ ok: false, error: strength.errors.join(' ') });
    return;
  }
  const record = otpChallenges.get(parsed.data.challengeId);
  if (!record || record.purpose !== 'password_reset') {
    res.status(404).json({ ok: false, error: 'Recovery token invalid or expired.' });
    return;
  }
  const hashMatches = safeEqualHex(record.codeHash, hashOtp(record.id, parsed.data.code));
  const check = evaluateOtpAttempt({
    state: record,
    candidateHash: hashMatches ? record.codeHash : 'mismatch',
    nowMs: Date.now(),
  });
  if (!check.ok) {
    if (!check.expired && !record.verified) record.attemptsUsed += 1;
    res.status(check.locked ? 423 : 400).json({ ok: false, error: check.reason });
    return;
  }
  record.verified = true;
  res.json({
    ok: true,
    resetAt: new Date().toISOString(),
    message:
      'Password reset token verified. Live Firebase Email/Password updates complete once Email/Password Auth is enabled in Firebase Console.',
  });
});

// Official Email Domain & Website Validation for Organizations
app.post('/api/auth/check-org-email', (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const websiteUrl = typeof req.body?.websiteUrl === 'string' ? req.body.websiteUrl : '';
  res.json(checkOfficialEmailDomain(email, websiteUrl));
});

// Binary Magic-Byte Image Validation (JPG, PNG, WebP only — rejects spoofed SVGs/executables)
const imageValSchema = z.object({
  dataUrl: z.string().min(32).max(7_500_000),
  maxBytes: z.number().int().min(10_000).max(5 * 1024 * 1024).optional(),
});

app.post('/api/media/validate-image', (req, res) => {
  const parsed = imageValSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ valid: false, error: 'Image payload missing or exceeds limit.' });
    return;
  }
  const match = parsed.data.dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    res.status(400).json({
      valid: false,
      error: 'Only JPG, JPEG, PNG, and WebP base64 image uploads are accepted.',
    });
    return;
  }
  const bytes = Buffer.from(match[2], 'base64');
  const check = validateImageMagicBytes(bytes, parsed.data.maxBytes ?? 5 * 1024 * 1024);
  if (!check.valid) {
    res.status(400).json({ valid: false, error: check.reason });
    return;
  }
  res.json({
    valid: true,
    detectedMime: check.detectedMime,
    sizeBytes: bytes.length,
    sanitizedId: `img_${crypto.randomBytes(8).toString('hex')}`,
  });
});

// Comprehensive Multilingual Text + Multimodal Image AI Moderation
const fullModSchema = z.object({
  contentType: z.enum(['poll', 'comment', 'ad', 'org_registration', 'profile', 'logo']).default('poll'),
  text: z.string().max(4000).default(''),
  imageDataUrl: z.string().max(7_500_000).optional(),
  role: z.enum(['individual', 'company', 'brand', 'advertiser', 'admin']).default('individual'),
});

app.post('/api/ai/moderate-content', async (req, res) => {
  if (!requireGeminiKey(res)) return;
  const parsed = fullModSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid moderation payload.' });
    return;
  }
  const { contentType, text, imageDataUrl, role } = parsed.data;
  if (!text.trim() && !imageDataUrl) {
    res.status(400).json({ error: 'Provide text or an image to moderate.' });
    return;
  }

  try {
    const blocks: Array<{ type: 'text'; text: string } | { type: 'image'; mime_type: string; data: string }> = [];
    if (imageDataUrl) {
      const match = imageDataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
      if (match) {
        const bytes = Buffer.from(match[2], 'base64');
        const magic = validateImageMagicBytes(bytes);
        if (!magic.valid || !magic.detectedMime) {
          res.status(400).json({ error: magic.reason || 'Invalid image content.' });
          return;
        }
        blocks.push({ type: 'image', mime_type: magic.detectedMime, data: match[2] });
      }
    }
    blocks.push({
      type: 'text',
      text: `Perform strict multilingual safety & policy moderation on this ${contentType} submitted by a "${role}" account.
Check for: explicit/pornographic content, graphic violence, threats, hate speech, harassment/bullying, terrorist propaganda, illegal activity, fraud/scams, impersonation, malicious links, CSAM, dangerous instructions, prohibited ads, deceptive claims, copyright violations, and (if role is "individual") prohibited commercial/product promotion.
Always mark uncertain=true for ambiguous satire, political opinion, or institutional identity claims so human moderators review them.

Content text:
${text.trim() || '(image-only submission)'}`,
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: blocks,
      system_instruction:
        'Return objective JSON moderation scoring. High-impact or uncertain decisions always require human review.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            riskScore: { type: 'integer' },
            uncertain: { type: 'boolean' },
            prohibitedCategories: { type: 'array', items: { type: 'string' } },
            reason: { type: 'string' },
            detectedLanguage: { type: 'string' },
          },
          required: ['riskScore', 'uncertain', 'prohibitedCategories', 'reason'],
        },
      },
    });
    const raw = JSON.parse(interaction.output_text?.trim() || '{}') as {
      riskScore?: number;
      uncertain?: boolean;
      prohibitedCategories?: string[];
      reason?: string;
      detectedLanguage?: string;
    };
    const routed = routeModerationRisk({
      riskScore: raw.riskScore ?? 25,
      uncertain: Boolean(raw.uncertain),
      prohibitedCategories: raw.prohibitedCategories || [],
      reviewThreshold: serverEmergencyControls ? 40 : 40,
      blockThreshold: 80,
    });
    res.json({
      riskScore: raw.riskScore ?? 25,
      uncertain: Boolean(raw.uncertain),
      prohibitedCategories: raw.prohibitedCategories || [],
      detectedLanguage: raw.detectedLanguage || 'auto',
      reason: raw.reason || 'Content evaluated by AI safety check.',
      ...routed,
      checkedAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Multimodal AI moderation error:', err);
    res.status(502).json({ error: 'AI moderation service unavailable. Holding content for manual review.' });
  }
});

// AI-Assisted Organization Verification (never auto-approves!)
const orgVerifyAiSchema = z.object({
  orgName: z.string().trim().min(2).max(160),
  categoryGroup: z.string().max(60),
  subType: z.string().max(60),
  officialEmail: z.string().trim().max(160),
  websiteUrl: z.string().trim().max(300).default(''),
  registrationNumber: z.string().trim().max(120),
  documentNames: z.array(z.string()).max(20).default([]),
  summary: z.string().trim().max(2000),
  existingOrgNames: z.array(z.string()).max(200).default([]),
});

app.post('/api/ai/verify-organization', async (req, res) => {
  const parsed = orgVerifyAiSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide complete organization details for AI review.' });
    return;
  }
  const d = parsed.data;
  const domainCheck = checkOfficialEmailDomain(d.officialEmail, d.websiteUrl);
  const nameNorm = d.orgName.toLowerCase().trim();
  const duplicateSuspected = d.existingOrgNames.some(
    (n) => n.toLowerCase().trim() === nameNorm || (n.length > 5 && nameNorm.includes(n.toLowerCase().trim()))
  );

  // If Gemini is unavailable, clearly report deterministic checks only without masking missing AI
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API key is not configured for AI document review.',
      domainCheck,
      duplicateSuspected,
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Assist a human Verification Admin in reviewing this organization application. NEVER auto-approve; recommend only "manual_review", "request_info", or "high_risk_flag".
Organization: ${d.orgName}
Group/Type: ${d.categoryGroup} / ${d.subType}
Official Email: ${d.officialEmail} (Free provider: ${domainCheck.isFreeProvider}, Matches website: ${domainCheck.matchesWebsiteDomain})
Website: ${d.websiteUrl || 'Not provided'}
Registration ID: ${d.registrationNumber}
Document references: ${d.documentNames.join(', ') || 'None'}
Duplicate suspected: ${duplicateSuspected}
Summary: ${d.summary}`,
      system_instruction:
        'Provide objective verification signals, risk score 0-100, and a recommendation for human Verification Admin review only.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            riskScore: { type: 'integer' },
            documentSignals: { type: 'array', items: { type: 'string' } },
            recommendation: { type: 'string' },
            summary: { type: 'string' },
          },
          required: ['riskScore', 'documentSignals', 'recommendation', 'summary'],
        },
      },
    });
    const out = JSON.parse(interaction.output_text?.trim() || '{}') as {
      riskScore?: number;
      documentSignals?: string[];
      recommendation?: string;
      summary?: string;
    };
    const safeRec =
      out.recommendation === 'high_risk_flag' || out.recommendation === 'request_info'
        ? out.recommendation
        : 'manual_review';

    res.json({
      assessment: {
        riskScore: Math.max(0, Math.min(100, Number(out.riskScore ?? 35))),
        domainMatch: domainCheck.matchesWebsiteDomain,
        freeEmailDetected: domainCheck.isFreeProvider,
        duplicateSuspected,
        documentSignals: Array.isArray(out.documentSignals) ? out.documentSignals : [],
        recommendation: safeRec,
        summary: out.summary || 'Queued for mandatory human Verification Admin review.',
        reviewedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    console.error('AI org verify error:', err);
    res.status(502).json({ error: 'AI organization screening failed. Proceed to manual review.' });
  }
});

// Mount Vite middleware in dev, static dist in production
async function start() {
  // Periodic lightweight UTC poll expiration sweep (every 15 minutes)
  runUtcExpirationSweep();
  setInterval(() => {
    runUtcExpirationSweep();
  }, 15 * 60 * 1000).unref();

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WEOPINION server running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start WEOPINION server:', err);
  process.exit(1);
});
