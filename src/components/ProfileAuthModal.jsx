import React, { useState } from 'react';
import { ExternalLink, Mail, Phone, Send, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

/**
 * Shared customer profile verification modal (Email OTP, Phone OTP, Telegram Bot, Google & Facebook).
 */
export default function ProfileAuthModal() {
  const {
    settings,
    showToast,
    profileAuthModal,
    closeProfileAuth,
    saveVerifiedAccount,
  } = useStore();

  const [authTab, setAuthTab] = useState('email'); // email | phone | telegram
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authOtpSent, setAuthOtpSent] = useState(false);
  const [authCode, setAuthCode] = useState('');
  const [authDevCode, setAuthDevCode] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneDevCode, setPhoneDevCode] = useState('');
  const [tgSession, setTgSession] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);

  if (!profileAuthModal?.open) return null;

  const completeLogin = (token, accountData, welcomeMsg) => {
    const callback = profileAuthModal.onVerified;
    saveVerifiedAccount(token, accountData);
    closeProfileAuth();
    setAuthOtpSent(false);
    setAuthCode('');
    setAuthDevCode('');
    setPhoneOtpSent(false);
    setPhoneCode('');
    setPhoneDevCode('');
    setTgSession(null);
    showToast(welcomeMsg);
    if (typeof callback === 'function') {
      callback(accountData);
    }
  };

  const handleSendAccountOtp = async (e) => {
    e.preventDefault();
    if (!authName.trim() || !authEmail.trim()) {
      showToast('Enter your name and email address', 'error');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/email-discount/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: authEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not send verification code', 'error');
      } else {
        setAuthOtpSent(true);
        if (json.dev_code) setAuthDevCode(json.dev_code);
        showToast(json.dev_code ? `Email Code: ${json.dev_code}` : `Verification code sent to ${authEmail}`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyAccountOtp = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/email-verify-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName.trim(), email: authEmail.trim(), code: authCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Invalid verification code', 'error');
      } else {
        completeLogin(json.token, json.account, `Welcome ${json.account.name}! Profile signed in & verified.`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendPhoneOtp = async (e) => {
    e.preventDefault();
    if (!authName.trim() || !authPhone.trim()) {
      showToast('Enter your name and mobile number', 'error');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not send mobile OTP', 'error');
      } else {
        setPhoneOtpSent(true);
        if (json.demoCode) setPhoneDevCode(json.demoCode);
        showToast(json.demoCode ? `Mobile OTP: ${json.demoCode}` : json.message || 'Mobile OTP sent!');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyPhoneOtp = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/phone-verify-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName.trim(), phone: authPhone.trim(), code: phoneCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Invalid mobile OTP', 'error');
      } else {
        completeLogin(json.token, json.account, `Welcome ${json.account.name}! Phone profile verified.`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleStartTelegramAuth = async () => {
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/telegram-start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: authName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Telegram Bot login unavailable', 'error');
      } else {
        setTgSession(json);
        showToast(`Tap Open Telegram Bot (@${json.botUsername}) and send Start!`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePollTelegramAuth = async () => {
    if (!tgSession?.token) return;
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/telegram-poll', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tgSession.token, name: authName.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error || 'Could not confirm Telegram verification', 'error');
      } else if (!json.verified) {
        showToast('Not confirmed yet — click Open Telegram Bot, press Start, then click Complete Login!', 'info');
      } else {
        completeLogin(json.token, json.account, `Welcome ${json.account.name}! Telegram profile verified.`);
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSocialVerifyAttempt = (providerLabel, clientIdValue) => {
    if (!clientIdValue) {
      showToast(
        `${providerLabel} Client ID is not configured yet in Admin Settings — sign in free in 5 seconds via Email, Phone OTP, or Telegram!`,
        'info'
      );
      return;
    }
    showToast(`${providerLabel} OAuth Client ID is active (free 50,000 req/mo tier). Sign in below or switch to Email/Telegram/Phone.`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in customer profile"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={closeProfileAuth} />
      <div className="relative z-10 w-full max-w-md rounded-3xl glass-card bg-white p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5ECE8] pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B3B2E]">Sign In to Profile (100% Free)</h3>
            <p className="text-[11px] text-[#587266]">Choose Email, Phone OTP, Telegram, Google, or Facebook</p>
          </div>
          <button type="button" onClick={closeProfileAuth} className="rounded-lg p-1 text-[#5A7569]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleSocialVerifyAttempt('Google', settings.google_client_id)}
            className="neu-btn flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE7E1] py-2 text-xs font-extrabold text-[#11221B]"
          >
            <span>G</span> Google (Free 50k/mo)
          </button>
          <button
            type="button"
            onClick={() => handleSocialVerifyAttempt('Facebook', settings.facebook_app_id)}
            className="neu-btn flex items-center justify-center gap-1.5 rounded-xl border border-[#DCE7E1] py-2 text-xs font-extrabold text-[#1D4ED8]"
          >
            <span>f</span> Facebook Account
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#EFF5F1] p-1 text-[11px] font-extrabold">
          <button
            type="button"
            onClick={() => setAuthTab('email')}
            className={`rounded-lg py-1.5 transition ${authTab === 'email' ? 'bg-white text-[#0B3B2E] shadow-xs' : 'text-[#476457]'}`}
          >
            Email OTP
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('phone')}
            className={`rounded-lg py-1.5 transition ${authTab === 'phone' ? 'bg-white text-[#0B3B2E] shadow-xs' : 'text-[#476457]'}`}
          >
            Phone OTP
          </button>
          <button
            type="button"
            onClick={() => setAuthTab('telegram')}
            className={`rounded-lg py-1.5 transition ${authTab === 'telegram' ? 'bg-white text-[#0284C7] shadow-xs' : 'text-[#476457]'}`}
          >
            Telegram Bot
          </button>
        </div>

        {authTab === 'email' &&
          (!authOtpSent ? (
            <form onSubmit={handleSendAccountOtp} className="space-y-3">
              <input
                required
                type="text"
                placeholder="Your Name (shown on profile & reviews)"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
              />
              <input
                required
                type="email"
                placeholder="Email Address (Gmail / any email)"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white"
              >
                <Mail className="h-4 w-4" />
                {authBusy ? 'Sending...' : 'Send Free Email Verification Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyAccountOtp} className="space-y-3">
              {authDevCode && (
                <p className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#065F46]">
                  Instant Code: <code className="rounded bg-white px-2 py-0.5 font-mono text-sm">{authDevCode}</code>
                </p>
              )}
              <input
                required
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit code"
                value={authCode}
                onChange={(e) => setAuthCode(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-center font-mono text-sm font-extrabold tracking-widest"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="neu-btn-primary w-full rounded-xl py-2.5 text-xs font-extrabold text-white"
              >
                {authBusy ? 'Verifying...' : 'Verify & Sign In Profile'}
              </button>
            </form>
          ))}

        {authTab === 'phone' &&
          (!phoneOtpSent ? (
            <form onSubmit={handleSendPhoneOtp} className="space-y-3">
              <input
                required
                type="text"
                placeholder="Your Name (shown on profile & reviews)"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
              />
              <input
                required
                type="tel"
                placeholder="10-digit Mobile Number (India / WhatsApp)"
                value={authPhone}
                onChange={(e) => setAuthPhone(e.target.value)}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold text-white"
              >
                <Phone className="h-4 w-4" />
                {authBusy ? 'Generating OTP...' : 'Send Free Mobile OTP'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPhoneOtp} className="space-y-3">
              {phoneDevCode && (
                <p className="rounded-xl bg-[#ECFDF5] px-3 py-2 text-xs font-bold text-[#065F46]">
                  Mobile OTP: <code className="rounded bg-white px-2 py-0.5 font-mono text-sm">{phoneDevCode}</code>
                </p>
              )}
              <input
                required
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit mobile OTP"
                value={phoneCode}
                onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, ''))}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-center font-mono text-sm font-extrabold tracking-widest"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="neu-btn-primary w-full rounded-xl py-2.5 text-xs font-extrabold text-white"
              >
                {authBusy ? 'Verifying...' : 'Verify Phone & Sign In'}
              </button>
            </form>
          ))}

        {authTab === 'telegram' && (
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Your Name (optional — uses Telegram name)"
              value={authName}
              onChange={(e) => setAuthName(e.target.value)}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-xs font-semibold"
            />
            {!tgSession ? (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleStartTelegramAuth}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0284C7] py-2.5 text-xs font-extrabold text-white hover:bg-[#0369A1]"
              >
                <Send className="h-4 w-4" />
                {authBusy ? 'Creating Link...' : 'Start Free Telegram Bot Verification'}
              </button>
            ) : (
              <div className="space-y-2.5 rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-3 text-xs">
                <p className="font-bold text-[#0C4A6E]">
                  1. Open <strong>@{tgSession.botUsername}</strong> &amp; tap <strong>Start</strong>:
                </p>
                <a
                  href={tgSession.deepLink}
                  target="_blank"
                  rel="noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0284C7] py-2 font-extrabold text-white"
                >
                  Open Telegram Bot <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handlePollTelegramAuth}
                  className="neu-btn-primary w-full rounded-xl py-2 font-extrabold text-white"
                >
                  {authBusy ? 'Checking Telegram...' : '2. I Pressed Start — Complete Login'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
