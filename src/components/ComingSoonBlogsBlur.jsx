import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Clock, ShieldCheck, Sparkles, UserCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildExternalBlogUrl, DEFAULT_COMMUNITY_BLOG_URL } from '../utils/blogLink';

const UPCOMING_BLOG_PREVIEWS = [
  {
    tag: 'Plant Care Guide',
    title: 'Amazon Sword (Echinodorus): Submerged vs Emersed Growth Tips',
    excerpt: 'How to transition emersed nursery leaves into lush underwater rosettes in warm Indian tap water.',
    readTime: '4 min read',
  },
  {
    tag: 'Bowl Lotus & Balcony',
    title: 'Pink Miniature Bowl Lotus: Clay Loam, Sunlight & Early Blooms',
    excerpt: 'Why non-draining wide ceramic bowls and 5–6 hours of sunlight trigger bright buds fast.',
    readTime: '5 min read',
  },
  {
    tag: 'Aquascaping & NRIs',
    title: 'Low-Tech No-CO2 Planted Tank Layouts for Mumbai, Delhi & UAENRIs',
    excerpt: 'Matching Anubias, Cryptocoryne & Red Root Floaters cleanly with zero melting stress.',
    readTime: '6 min read',
  },
];

/**
 * Blurred blog preview grid overlaid with a frosted glass-blur "Coming Soon" banner.
 */
export default function ComingSoonBlogsBlur() {
  const { settings, account, openProfileAuth, requestBlogVisit } = useStore();
  const navigate = useNavigate();

  const resolvedBlogSetting =
    settings.external_blog_url === undefined ? DEFAULT_COMMUNITY_BLOG_URL : settings.external_blog_url;
  const externalBlogHref = resolvedBlogSetting ? buildExternalBlogUrl(resolvedBlogSetting, account) : '';

  return (
    <section
      aria-label="Upcoming aquascaping blogs coming soon"
      className="relative mt-8 overflow-hidden rounded-3xl glass-card p-5 sm:p-8"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F2EC] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#0D5C46]">
            <BookOpen className="h-3 w-3" /> Aquascaping Blogs &amp; Tank Journals
          </span>
          <h2 className="mt-1.5 font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">
            Storefront Aquascape Blogs
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 text-[11px] font-extrabold text-[#92400E]">
          <Clock className="h-3.5 w-3.5" /> Coming Soon
        </span>
      </div>

      {/* Relative stage: blurred blog cards underneath + frosted glass Coming Soon overlay on top */}
      <div className="relative overflow-hidden rounded-2xl">
        <div
          aria-hidden="true"
          className="grid gap-4 md:grid-cols-3 blur-[4px] opacity-75 select-none pointer-events-none scale-[1.01]"
        >
          {UPCOMING_BLOG_PREVIEWS.map((post, idx) => (
            <article
              key={idx}
              className="rounded-2xl border border-[#DCE7E1] bg-white/85 p-4 space-y-2.5 shadow-xs"
            >
              <div className="h-28 w-full rounded-xl bg-gradient-to-br from-[#D1FAE5] via-[#E0F2FE] to-[#FEF3C7] p-3 flex items-end">
                <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0B3B2E]">
                  {post.tag}
                </span>
              </div>
              <h3 className="font-display text-sm font-bold text-[#0B3B2E] leading-snug">{post.title}</h3>
              <p className="text-xs text-[#436053] leading-relaxed">{post.excerpt}</p>
              <div className="pt-1 text-[11px] font-bold text-[#0D5C46]">{post.readTime} →</div>
            </article>
          ))}
        </div>

        {/* Frosted Glass-Blur Overlay */}
        <div className="glass-blog-overlay absolute inset-0 z-10 flex items-center justify-center p-4 sm:p-6">
          <div className="w-full max-w-lg rounded-3xl border border-white/75 bg-white/65 px-5 py-6 text-center shadow-2xl backdrop-blur-xl sm:px-8 sm:py-7 space-y-3.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B2E] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#FDE68A] shadow-sm">
              <Sparkles className="h-3.5 w-3.5" /> Coming Soon
            </div>
            <h3 className="font-display text-2xl font-bold text-[#0B3B2E] sm:text-3xl">
              Blogs Launching Soon
            </h3>
            <p className="mx-auto max-w-md text-xs leading-relaxed font-medium text-[#2C463B] sm:text-sm">
              Step-by-step aquascaping tutorials, nursery care videos &amp; hobbyist tank diaries are coming soon right
              here. Sign in to your profile first before visiting our external Aquascaping Blog!
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {account ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] px-3.5 py-2 text-xs font-extrabold text-[#15803D]">
                  <UserCheck className="h-4 w-4" /> Signed in as {account.name}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => openProfileAuth()}
                  className="neu-btn inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] px-4 py-2.5 text-xs font-extrabold text-[#0B3B2E]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#0D5C46]" />
                  Sign In Profile First
                </button>
              )}

              <button
                type="button"
                onClick={() =>
                  requestBlogVisit({ href: externalBlogHref, internalPath: '/blog', onNavigate: navigate })
                }
                className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white"
              >
                <BookOpen className="h-4 w-4" />
                Visit Aquascaping Blog →
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
