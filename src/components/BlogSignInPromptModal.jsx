import React from 'react';
import { BookOpen, ExternalLink, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';

/**
 * Confirmation prompt shown before navigating to the Aquascaping Blog
 * asking whether the visitor signed into their profile first.
 */
export default function BlogSignInPromptModal() {
  const { blogPrompt, closeBlogPrompt, openProfileAuth } = useStore();

  if (!blogPrompt?.open) return null;

  const handleSignInFirst = () => {
    const proceedFn = blogPrompt.onProceed;
    closeBlogPrompt();
    openProfileAuth((verifiedAccount) => {
      if (typeof proceedFn === 'function') {
        proceedFn(verifiedAccount);
      }
    });
  };

  const handleVisitBlog = () => {
    const proceedFn = blogPrompt.onProceed;
    closeBlogPrompt();
    if (typeof proceedFn === 'function') {
      proceedFn(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in profile before visiting blog"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div className="fixed inset-0 bg-black/55 backdrop-blur-sm" onClick={closeBlogPrompt} />
      <div className="relative z-10 w-full max-w-md rounded-3xl glass-card bg-white/95 p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#E6F2EC] text-[#0D5C46]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#92400E]">
                Quick Profile Check
              </span>
              <h3 className="mt-0.5 font-display text-lg font-bold leading-snug text-[#0B3B2E]">
                Did you sign in to your profile before visiting the blog?
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={closeBlogPrompt}
            aria-label="Close prompt"
            className="rounded-lg p-1 text-[#5A7569] hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[#436053]">
          Sign in free (Email, Phone OTP, Telegram, Google, or Facebook) to link your MoonStar Cart Aqua profile,
          post photos &amp; reviews, and carry your hobbyist identity into our Aquascaping Blog &amp; Community.
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={handleSignInFirst}
            className="neu-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold text-white"
          >
            <ShieldCheck className="h-4 w-4" />
            Sign In / Create Profile First
          </button>

          <button
            type="button"
            onClick={handleVisitBlog}
            className="neu-btn flex w-full items-center justify-center gap-2 rounded-xl border border-[#DCE7E1] py-2.5 text-xs font-extrabold text-[#0B3B2E]"
          >
            <UserCheck className="h-4 w-4 text-[#0D5C46]" />
            Yes, Already Signed In — Open Blog
            <ExternalLink className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleVisitBlog}
            className="w-full py-1.5 text-center text-[11px] font-bold text-[#5A7569] hover:text-[#0B3B2E] hover:underline"
          >
            Skip &amp; visit blog without signing in →
          </button>
        </div>
      </div>
    </div>
  );
}
