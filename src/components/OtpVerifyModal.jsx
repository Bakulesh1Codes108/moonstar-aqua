import React, { useEffect, useState } from 'react';
import { ShieldCheck, X, MessageCircle, Sparkles, CheckCircle2, RefreshCw } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppLink } from '../utils/whatsapp';

export default function OtpVerifyModal({ open, initialPhone = '', onClose, onVerified }) {
  const { settings, showToast } = useStore();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('PHONE'); // PHONE | CODE
  const [otpInput, setOtpInput] = useState('');
  const [demoCode, setDemoCode] = useState('');
  const [provider, setProvider] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (open) {
      const digits = String(initialPhone || '').replace(/\D/g, '').slice(-10);
      setPhone(digits);
      setStep('PHONE');
      setOtpInput('');
      setDemoCode('');
      setStatusMsg('');
      setCooldown(0);
    }
  }, [open, initialPhone]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!open) return null;

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    const digits = phone.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) {
      showToast('Please enter a valid 10-digit mobile number', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: digits }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not send OTP', 'error');
        return;
      }
      setProvider(data.provider || 'free_screen');
      setDemoCode(data.demoCode || '');
      setStatusMsg(data.message || 'OTP generated!');
      setStep('CODE');
      setCooldown(30);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (!otpInput.trim()) {
      showToast('Enter the 6-digit OTP', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otpInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Incorrect OTP', 'error');
        return;
      }
      showToast('Mobile number verified!');
      onVerified(data.phone);
    } finally {
      setLoading(false);
    }
  };

  const storeWaLink = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${settings.store_name || 'MoonStar Cart Aqua'}, please send my verification OTP for mobile +91 ${phone}.`
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Verify Mobile Number"
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
    >
      <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5ECE8] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F2EC] text-[#0D5C46]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B3B2E]">Verify Mobile Number</h3>
              <p className="text-[11px] text-[#587266]">Quick 6-digit OTP verification</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close OTP modal"
            className="rounded-xl p-1.5 text-[#587266] hover:bg-[#EFF5F1]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'PHONE' ? (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#355246]">Mobile / WhatsApp Number</label>
              <div className="flex items-center rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2.5 focus-within:border-[#0D5C46]">
                <span className="mr-2 text-sm font-bold text-[#5A7569]">+91</span>
                <input
                  required
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full bg-transparent text-sm font-bold text-[#11221B] focus:outline-none"
                />
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-[#5A7569]">
              By continuing, you agree to receive order status updates and verification OTP via SMS or WhatsApp.
            </p>

            <button
              type="submit"
              disabled={loading || phone.length < 10}
              className="w-full rounded-xl bg-[#0B3B2E] py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0F513E] disabled:opacity-50"
            >
              {loading ? 'Sending OTP...' : 'Get OTP'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="rounded-xl bg-[#F2F8F5] px-3.5 py-2.5 text-xs text-[#2E4A3E]">
              {statusMsg}{' '}
              <button
                type="button"
                onClick={() => setStep('PHONE')}
                className="ml-1 font-bold text-[#0D5C46] underline"
              >
                Change
              </button>
            </div>

            {/* Free On-Screen OTP Display (when Free Instant OTP mode is active) */}
            {demoCode && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#86EFAC] bg-[#ECFDF5] p-3.5">
                <div>
                  <p className="flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wide text-[#065F46]">
                    <Sparkles className="h-3.5 w-3.5" /> Free Instant OTP
                  </p>
                  <p className="mt-0.5 font-mono text-xl font-black tracking-widest text-[#0B3B2E]">{demoCode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOtpInput(demoCode)}
                  className="rounded-xl bg-[#0D5C46] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#094736]"
                >
                  Auto-Fill
                </button>
              </div>
            )}

            {/* Free WhatsApp Assisted Option */}
            {provider === 'whatsapp_assist' && (
              <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-[#166534]">
                  Request your 6-digit OTP on WhatsApp for free — our store desk will send it right back!
                </p>
                <a
                  href={storeWaLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] py-2.5 text-xs font-extrabold text-white hover:bg-[#15803D]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Request OTP on WhatsApp
                </a>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#355246]">Enter 6-Digit OTP</label>
              <input
                autoFocus
                required
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-4 py-3 text-center font-mono text-xl font-extrabold tracking-[0.4em] text-[#0B3B2E] focus:border-[#0D5C46] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpInput.length < 6}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B2E] py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#0F513E] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {loading ? 'Verifying...' : 'Verify OTP'}
            </button>

            <div className="text-center">
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={() => handleSendOtp()}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D5C46] disabled:text-[#879E93]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
