import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { AUTH_VISUAL_IMG } from '../data/seedData';
import { EXTENDED_COUNTRIES } from '../data/countries';
import { getCitiesForState, getStatesForCountry } from '../data/geography';
import { SUPPORTED_LANGUAGES } from '../data/languages';
import { evaluatePasswordStrength, validateMinimumAge } from '../utils/authBadges';
import type { AccountRole, UserProfile } from '../types';

type AuthMode = 'signin' | 'signup_choice' | 'signup_individual' | 'otp_verify' | 'forgot';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onGoogleSignIn: (role: AccountRole, countryCode: string) => Promise<void>;
  onDemoSignIn: (role: AccountRole, countryCode: string) => void;
  onCompleteIndividualSignup: (profile: UserProfile) => void;
  onOpenOrgOnboarding: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onGoogleSignIn,
  onDemoSignIn,
  onCompleteIndividualSignup,
  onOpenOrgOnboarding,
}) => {
  const [mode, setMode] = useState<AuthMode>('signin');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Sign-In state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rolePreview, setRolePreview] = useState<AccountRole>('individual');

  // Individual Registration state
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [dialCode, setDialCode] = useState('+91');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [countrySearch, setCountrySearch] = useState('');
  const [countryCode, setCountryCode] = useState('IN');
  const [stateProvince, setStateProvince] = useState('Maharashtra');
  const [city, setCity] = useState('Pune');
  const [postalCode, setPostalCode] = useState('');
  const [dob, setDob] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [photoPreview, setPhotoPreview] = useState<string | undefined>(undefined);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  // OTP Verification state
  const [emailChallengeId, setEmailChallengeId] = useState<string | null>(null);
  const [smsChallengeId, setSmsChallengeId] = useState<string | null>(null);
  const [emailOtpPreview, setEmailOtpPreview] = useState<string | null>(null);
  const [smsOtpPreview, setSmsOtpPreview] = useState<string | null>(null);
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [smsOtpInput, setSmsOtpInput] = useState('');
  const [emailOtpDone, setEmailOtpDone] = useState(false);
  const [smsOtpDone, setSmsOtpDone] = useState(false);

  // Forgot Password state
  const [resetEmail, setResetEmail] = useState('');
  const [resetChallengeId, setResetChallengeId] = useState<string | null>(null);
  const [resetPreviewCode, setResetPreviewCode] = useState<string | null>(null);
  const [resetCode, setResetCode] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetConfirmPass, setResetConfirmPass] = useState('');

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return EXTENDED_COUNTRIES;
    return EXTENDED_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const states = useMemo(() => getStatesForCountry(countryCode), [countryCode]);
  const cities = useMemo(
    () => (stateProvince ? getCitiesForState(countryCode, stateProvince) : []),
    [countryCode, stateProvince]
  );

  const passStrength = useMemo(() => evaluatePasswordStrength(password), [password]);
  const resetStrength = useMemo(() => evaluatePasswordStrength(resetNewPass), [resetNewPass]);

  if (!open) return null;

  const resetMessages = () => {
    setError(null);
    setInfo(null);
  };

  const handleClose = () => {
    resetMessages();
    onClose();
  };

  const handleGoogle = async () => {
    resetMessages();
    setBusy(true);
    try {
      await onGoogleSignIn('individual', countryCode);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Google Sign-In popup could not complete. Try preview session or configure popup permissions.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Profile photo must be JPG, PNG, or WebP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Profile photo must be smaller than 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const sendOtp = async (
    target: string,
    channel: 'email' | 'sms',
    purpose: 'registration' | 'password_reset'
  ) => {
    const resp = await fetch('/api/auth/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target, channel, purpose }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || `Failed to send ${channel} OTP.`);
    return data as { challengeId: string; previewDeliveryCode?: string; message: string };
  };

  const handleStartIndividualSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!fullName.trim() || !username.trim() || !email.trim() || !mobileNumber.trim()) {
      setError('Full name, username, email address, and mobile number are required.');
      return;
    }
    if (!/^[a-zA-Z0-9_.-]{3,30}$/.test(username.trim())) {
      setError('Username must be 3–30 characters using letters, numbers, dots, hyphens, or underscores.');
      return;
    }
    if (!passStrength.valid) {
      setError(`Password policy: ${passStrength.errors.join(' ')}`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    const ageCheck = validateMinimumAge(dob, 13);
    if (!ageCheck.valid) {
      setError(ageCheck.reason || 'Valid date of birth is required.');
      return;
    }
    if (!termsAccepted || !privacyAccepted) {
      setError('You must accept the Terms & Conditions and Privacy Policy to continue.');
      return;
    }

    setBusy(true);
    try {
      const fullPhone = `${dialCode.trim()} ${mobileNumber.trim()}`;
      const [emailRes, smsRes] = await Promise.all([
        sendOtp(email.trim(), 'email', 'registration'),
        sendOtp(fullPhone, 'sms', 'registration'),
      ]);
      setEmailChallengeId(emailRes.challengeId);
      setSmsChallengeId(smsRes.challengeId);
      setEmailOtpPreview(emailRes.previewDeliveryCode || null);
      setSmsOtpPreview(smsRes.previewDeliveryCode || null);
      setEmailOtpDone(false);
      setSmsOtpDone(false);
      setMode('otp_verify');
      setInfo('Verification codes issued for both email and mobile. Complete both to activate your verified account.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not initiate OTP verification.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyChannelOtp = async (channel: 'email' | 'sms') => {
    resetMessages();
    const challengeId = channel === 'email' ? emailChallengeId : smsChallengeId;
    const code = (channel === 'email' ? emailOtpInput : smsOtpInput).trim();
    if (!challengeId || !/^\d{6}$/.test(code)) {
      setError(`Enter the 6-digit ${channel === 'email' ? 'email' : 'SMS'} OTP code.`);
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, code }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.verified) {
        setError(data.error || 'OTP verification failed.');
        return;
      }
      if (channel === 'email') setEmailOtpDone(true);
      else setSmsOtpDone(true);
      setInfo(`${channel === 'email' ? 'Email' : 'Mobile number'} verified successfully.`);
    } catch {
      setError('Could not reach OTP verification service.');
    } finally {
      setBusy(false);
    }
  };

  const handleResendOtp = async (channel: 'email' | 'sms') => {
    resetMessages();
    setBusy(true);
    try {
      const target = channel === 'email' ? email.trim() : `${dialCode.trim()} ${mobileNumber.trim()}`;
      const res = await sendOtp(target, channel, 'registration');
      if (channel === 'email') {
        setEmailChallengeId(res.challengeId);
        setEmailOtpPreview(res.previewDeliveryCode || null);
      } else {
        setSmsChallengeId(res.challengeId);
        setSmsOtpPreview(res.previewDeliveryCode || null);
      }
      setInfo(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resend cooldown active.');
    } finally {
      setBusy(false);
    }
  };

  const handleFinishVerifiedSignup = () => {
    if (!emailOtpDone || !smsOtpDone) {
      setError('Both email OTP and mobile OTP must be verified before completing registration.');
      return;
    }
    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      uid: `ind-${Date.now()}`,
      fullName: fullName.trim(),
      displayName: fullName.trim(),
      username: username.trim(),
      dateOfBirth: dob,
      email: email.trim().toLowerCase(),
      phone: `${dialCode.trim()} ${mobileNumber.trim()}`,
      countryCode,
      stateProvince: stateProvince.trim(),
      city: city.trim(),
      postalCode: postalCode.trim(),
      preferredLanguage,
      photoURL: photoPreview,
      authProvider: 'email_password',
      termsAcceptedAt: now,
      privacyAcceptedAt: now,
      role: 'individual',
      emailVerified: true,
      phoneVerified: true,
      locationSelfDeclared: true,
      locationConfidence: 'self_declared',
      planTier: 'FREE',
      pollCredits: 0,
      verificationStatus: 'verified',
      publicIdentityConsent: false,
      marketingConsent: false,
      followingIds: [],
      connectionIds: [],
      savedPollIds: [],
    };
    onCompleteIndividualSignup(newProfile);
    onClose();
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!resetEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch('/api/auth/password-reset/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: resetEmail.trim() }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not initiate password recovery.');
        return;
      }
      setResetChallengeId(data.challengeId);
      setResetPreviewCode(data.previewDeliveryCode || null);
      setInfo(data.message);
    } catch {
      setError('Could not reach password recovery endpoint.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    if (!resetChallengeId || !/^\d{6}$/.test(resetCode.trim())) {
      setError('Enter the 6-digit recovery code.');
      return;
    }
    if (!resetStrength.valid) {
      setError(resetStrength.errors.join(' '));
      return;
    }
    if (resetNewPass !== resetConfirmPass) {
      setError('New passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const resp = await fetch('/api/auth/password-reset/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId: resetChallengeId,
          code: resetCode.trim(),
          newPassword: resetNewPass,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        setError(data.error || 'Recovery failed.');
        return;
      }
      setInfo(data.message);
      setResetChallengeId(null);
      setResetCode('');
      setResetNewPass('');
      setResetConfirmPass('');
    } catch {
      setError('Could not reach recovery service.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    resetMessages();
    onDemoSignIn(rolePreview, countryCode);
    onClose();
  };

  const selectOrgFlow = () => {
    onClose();
    onOpenOrgOnboarding();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="WEOPINION authentication"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl my-auto rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1630] grid grid-cols-1 md:grid-cols-12 max-h-[92vh]">
        {/* Visual Identity Panel */}
        <div className="hidden md:flex md:col-span-5 relative bg-[#060E1F] flex-col justify-between">
          <img
            src={AUTH_VISUAL_IMG}
            alt="WEOPINION global network"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div className="relative z-10 p-6 flex items-center gap-2.5">
            <BrandMark size={38} />
            <div>
              <div className="font-display text-lg font-extrabold tracking-tight text-white">WEOPINION</div>
              <div className="text-[10px] font-medium text-cyan-300">Real People. Verified Opinions. Live Insights.</div>
            </div>
          </div>
          <div className="relative z-10 p-6 bg-gradient-to-t from-[#060E1F] via-[#060E1F]/80 to-transparent space-y-3 text-white">
            <p className="text-sm font-semibold leading-snug">
              OUR VOICES. OUR OPINIONS. OUR WORLD.
            </p>
            <ul className="space-y-1.5 text-[11px] text-blue-100/90">
              <li className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> Dual Email &amp; Mobile OTP Verification</li>
              <li className="flex items-center gap-2"><Lock className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> Locked Country, Email &amp; Mobile Integrity</li>
              <li className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" /> Separate Official Org &amp; Personnel Accounts</li>
            </ul>
          </div>
        </div>

        {/* Form Area */}
        <div className="md:col-span-7 p-5 sm:p-7 overflow-y-auto space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="md:hidden mb-2">
                <BrandMark variant="horizontal" size={28} />
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                {mode === 'signin' && 'Sign In to WEOPINION'}
                {mode === 'signup_choice' && 'Create Your Account'}
                {mode === 'signup_individual' && 'Individual Registration'}
                {mode === 'otp_verify' && 'Verify Email & Mobile OTP'}
                {mode === 'forgot' && 'Forgot Password'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {mode === 'signin' && 'Sign in securely with verified credentials or OAuth.'}
                {mode === 'signup_choice' && 'Choose the account type that matches your identity.'}
                {mode === 'signup_individual' && 'Complete all details. Country, email, and mobile lock after OTP verification.'}
                {mode === 'otp_verify' && 'Both codes must be verified before activating your Verified Individual badge.'}
                {mode === 'forgot' && 'Secure non-enumerating password recovery with expiring OTP token.'}
              </p>
            </div>
            <button
              type="button"
              aria-label="Close authentication modal"
              onClick={handleClose}
              className="text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Primary Mode Tabs */}
          {mode !== 'otp_verify' && (
            <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold">
              <button
                type="button"
                onClick={() => { resetMessages(); setMode('signin'); }}
                className={`pb-2 border-b-2 transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'border-blue-600 dark:border-cyan-400 text-blue-700 dark:text-cyan-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { resetMessages(); setMode('signup_choice'); }}
                className={`pb-2 border-b-2 transition-colors cursor-pointer ${
                  mode === 'signup_choice' || mode === 'signup_individual'
                    ? 'border-blue-600 dark:border-cyan-400 text-blue-700 dark:text-cyan-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => { resetMessages(); setMode('forgot'); }}
                className={`pb-2 border-b-2 transition-colors cursor-pointer ${
                  mode === 'forgot'
                    ? 'border-blue-600 dark:border-cyan-400 text-blue-700 dark:text-cyan-400'
                    : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                Forgot Password?
              </button>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-800 dark:text-rose-200">
              {error}
            </div>
          )}
          {info && (
            <div role="status" className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
              {info}
            </div>
          )}

          {/* SIGN IN */}
          {mode === 'signin' && (
            <div className="space-y-4">
              <form onSubmit={handlePreviewSignIn} className="space-y-3">
                <label className="block text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <span>Email address or username</span>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@domain.com or @username"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  />
                </label>

                <label className="block text-xs text-slate-700 dark:text-slate-300 space-y-1">
                  <span>Password</span>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full px-3 py-2 pr-10 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-2.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                    <span>Preview Role</span>
                    <select
                      value={rolePreview}
                      onChange={(e) => setRolePreview(e.target.value as AccountRole)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                    >
                      <option value="individual">Individual User</option>
                      <option value="company">Company Account</option>
                      <option value="brand">Brand Account</option>
                      <option value="advertiser">Advertiser Account</option>
                      <option value="admin">Master Super Admin</option>
                    </select>
                  </label>
                  <label className="text-[11px] text-slate-600 dark:text-slate-400 space-y-1">
                    <span>Country</span>
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                    >
                      {EXTENDED_COUNTRIES.map((c) => (
                        <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </form>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => { resetMessages(); setMode('forgot'); }}
                  className="font-semibold text-blue-600 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
                <button
                  type="button"
                  onClick={() => { resetMessages(); setMode('signup_choice'); }}
                  className="text-slate-600 dark:text-slate-300 hover:underline cursor-pointer"
                >
                  Create Account
                </button>
              </div>

              <div className="relative py-1">
                <div className="border-t border-slate-200 dark:border-slate-800" />
                <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-white dark:bg-[#0B1630] px-2.5 text-[10px] uppercase tracking-wider text-slate-500 whitespace-nowrap">
                  Or continue with
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogle}
                  className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Google
                </button>
                <button
                  type="button"
                  onClick={() => setInfo('Apple Sign-In requires enabling Apple OAuth provider in Firebase Console. Mobile OTP remains required after social login.')}
                  className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Apple
                </button>
                <button
                  type="button"
                  onClick={() => setInfo('Facebook Sign-In requires enabling Facebook OAuth provider in Firebase Console. Mobile OTP remains required after social login.')}
                  className="py-2 px-3 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Facebook
                </button>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Google Sign-In is configured via Firebase Auth. Email/Password, Phone SMS, Apple, and Facebook providers require activation in Firebase Console for live federated login.
              </p>
            </div>
          )}

          {/* SIGN-UP ACCOUNT TYPE CHOOSER */}
          {mode === 'signup_choice' && (
            <div className="space-y-3">
              {[
                {
                  id: 'individual',
                  title: 'Individual Account',
                  desc: 'Citizens participating in polls, posting non-commercial opinions, commenting, and sharing.',
                  icon: UserCheck,
                  action: () => { resetMessages(); setMode('signup_individual'); },
                },
                {
                  id: 'company',
                  title: 'Company / Brand Account',
                  desc: 'Official corporate email, mobile OTP, KYB verification, paid multi-region polls, and team personnel.',
                  icon: Building2,
                  action: selectOrgFlow,
                },
                {
                  id: 'government',
                  title: 'Government Agency / Public Body',
                  desc: 'Official domain & manual Verification Admin review for Royal Blue Official Government badge.',
                  icon: Landmark,
                  action: selectOrgFlow,
                },
                {
                  id: 'ngo',
                  title: 'NGO / Non-Profit Organization',
                  desc: 'Verified charity, foundation, society, or social welfare organization (Green Verified NGO badge).',
                  icon: Users,
                  action: selectOrgFlow,
                },
                {
                  id: 'other',
                  title: 'Other Institution (Political, Edu, Health, News, Science)',
                  desc: 'Specialized onboarding across Groups B–I with AI-assisted document screening & human approval.',
                  icon: ShieldCheck,
                  action: selectOrgFlow,
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={card.action}
                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 dark:hover:border-cyan-400 bg-slate-50/70 dark:bg-[#060E1F] p-3.5 flex items-start gap-3 transition-colors cursor-pointer"
                  >
                    <Icon className="w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">{card.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{card.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* INDIVIDUAL REGISTRATION FORM */}
          {mode === 'signup_individual' && (
            <form onSubmit={handleStartIndividualSignup} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Full Name *</span>
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Username *</span>
                  <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="aarav_mehta" required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Email Address *</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Mobile Number *</span>
                  <div className="flex gap-1.5">
                    <input value={dialCode} onChange={(e) => setDialCode(e.target.value)} aria-label="Country dial code" className="w-16 px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                    <input value={mobileNumber} onChange={(e) => setMobileNumber(e.target.value)} placeholder="9820144012" required className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                  </div>
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Password *</span>
                  <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                  {password && (
                    <span className={`block text-[10px] ${passStrength.valid ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      Strength: {passStrength.label} {passStrength.errors[0] || ''}
                    </span>
                  )}
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Confirm Password *</span>
                  <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Country (locks after OTP) *</span>
                  <input
                    type="text"
                    placeholder="Search country..."
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    className="w-full px-2.5 py-1 mb-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  />
                  <select
                    value={countryCode}
                    onChange={(e) => {
                      const next = e.target.value;
                      setCountryCode(next);
                      const ns = getStatesForCountry(next);
                      setStateProvince(ns[0]?.name || '');
                      setCity('');
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                  >
                    {filteredCountries.map((c) => (
                      <option key={c.code} value={c.code}>{c.flag} {c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>State / Province</span>
                  {states.length > 0 ? (
                    <select value={stateProvince} onChange={(e) => { setStateProvince(e.target.value); setCity(''); }} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white mt-7">
                      <option value="">Select state</option>
                      {states.map((s) => <option key={s.code} value={s.name}>{s.name}</option>)}
                    </select>
                  ) : (
                    <input value={stateProvince} onChange={(e) => setStateProvince(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white mt-7" />
                  )}
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>City</span>
                  {cities.length > 0 ? (
                    <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white mt-7">
                      <option value="">Select city</option>
                      {cities.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                    </select>
                  ) : (
                    <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white mt-7" />
                  )}
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Postal / PIN Code</span>
                  <input value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Date of Birth * (13+)</span>
                  <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                </label>
                <label className="space-y-1 text-slate-700 dark:text-slate-300">
                  <span>Preferred Language</span>
                  <select value={preferredLanguage} onChange={(e) => setPreferredLanguage(e.target.value)} className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white">
                    {SUPPORTED_LANGUAGES.map((l) => <option key={l.code} value={l.name}>{l.nativeName}</option>)}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 cursor-pointer hover:border-blue-500">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{photoPreview ? 'Replace Profile Photo' : 'Upload Profile Photo (Optional)'}</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} className="sr-only" />
                </label>
                {photoPreview && (
                  <img src={photoPreview} alt="Avatar preview" className="w-9 h-9 rounded-full object-cover border border-slate-300 dark:border-slate-700" />
                )}
              </div>

              <div className="space-y-1.5 pt-1 text-slate-700 dark:text-slate-300">
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5" />
                  <span>I accept the WEOPINION Terms &amp; Conditions and non-commercial Individual publishing rules.</span>
                </label>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} className="mt-0.5" />
                  <span>I consent to the Privacy Policy, OTP verification, and locking of verified country, email, and mobile.</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Sending OTP Codes...' : 'Continue to Email & Mobile OTP Verification'}
              </button>
            </form>
          )}

          {/* DUAL OTP VERIFICATION STEP */}
          {mode === 'otp_verify' && (
            <div className="space-y-4 text-xs">
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-blue-600 dark:text-cyan-400" /> Email OTP ({email})
                  </span>
                  {emailOtpDone && <span className="text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</span>}
                </div>
                {emailOtpPreview && !emailOtpDone && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-mono">
                    Preview sandbox code: <strong>{emailOtpPreview}</strong>
                  </p>
                )}
                {!emailOtpDone && (
                  <div className="flex gap-2">
                    <input value={emailOtpInput} onChange={(e) => setEmailOtpInput(e.target.value)} maxLength={6} placeholder="6-digit code" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-900 dark:text-white font-mono" />
                    <button type="button" disabled={busy} onClick={() => handleVerifyChannelOtp('email')} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer">Verify</button>
                    <button type="button" disabled={busy} onClick={() => handleResendOtp('email')} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer">Resend</button>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#060E1F] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-blue-600 dark:text-cyan-400" /> SMS OTP ({dialCode} {mobileNumber})
                  </span>
                  {smsOtpDone && <span className="text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Verified</span>}
                </div>
                {smsOtpPreview && !smsOtpDone && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 font-mono">
                    Preview sandbox code: <strong>{smsOtpPreview}</strong>
                  </p>
                )}
                {!smsOtpDone && (
                  <div className="flex gap-2">
                    <input value={smsOtpInput} onChange={(e) => setSmsOtpInput(e.target.value)} maxLength={6} placeholder="6-digit code" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1630] text-slate-900 dark:text-white font-mono" />
                    <button type="button" disabled={busy} onClick={() => handleVerifyChannelOtp('sms')} className="px-3 py-2 rounded-lg bg-blue-600 text-white font-semibold cursor-pointer">Verify</button>
                    <button type="button" disabled={busy} onClick={() => handleResendOtp('sms')} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer">Resend</button>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!emailOtpDone || !smsOtpDone}
                onClick={handleFinishVerifiedSignup}
                className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer"
              >
                Complete Verified Registration &amp; Lock Primary Details
              </button>
            </div>
          )}

          {/* FORGOT PASSWORD */}
          {mode === 'forgot' && (
            <div className="space-y-4 text-xs">
              {!resetChallengeId ? (
                <form onSubmit={handleRequestPasswordReset} className="space-y-3">
                  <label className="block space-y-1 text-slate-700 dark:text-slate-300">
                    <span>Verified email address</span>
                    <input
                      type="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                      placeholder="you@domain.com"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white"
                    />
                  </label>
                  <button type="submit" disabled={busy} className="w-full py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 cursor-pointer">
                    {busy ? 'Issuing Recovery Token...' : 'Send Recovery OTP'}
                  </button>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    For security, we never disclose whether an email address belongs to an existing account.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleConfirmPasswordReset} className="space-y-3">
                  {resetPreviewCode && (
                    <p className="text-[11px] text-amber-700 dark:text-amber-300 font-mono">
                      Preview recovery OTP: <strong>{resetPreviewCode}</strong>
                    </p>
                  )}
                  <label className="block space-y-1 text-slate-700 dark:text-slate-300">
                    <span>6-Digit Recovery OTP</span>
                    <input value={resetCode} onChange={(e) => setResetCode(e.target.value)} maxLength={6} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] font-mono text-slate-900 dark:text-white" />
                  </label>
                  <label className="block space-y-1 text-slate-700 dark:text-slate-300">
                    <span>New Password</span>
                    <input type="password" value={resetNewPass} onChange={(e) => setResetNewPass(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                    {resetNewPass && (
                      <span className={`block text-[10px] ${resetStrength.valid ? 'text-emerald-600' : 'text-amber-600'}`}>
                        {resetStrength.label} {resetStrength.errors[0] || ''}
                      </span>
                    )}
                  </label>
                  <label className="block space-y-1 text-slate-700 dark:text-slate-300">
                    <span>Confirm New Password</span>
                    <input type="password" value={resetConfirmPass} onChange={(e) => setResetConfirmPass(e.target.value)} required className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#060E1F] text-slate-900 dark:text-white" />
                  </label>
                  <button type="submit" disabled={busy} className="w-full py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer">
                    Verify OTP &amp; Reset Password
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
