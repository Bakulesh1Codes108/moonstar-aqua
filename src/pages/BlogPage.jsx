import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  Search,
  ArrowLeft,
  Globe2,
  MessageCircle,
  Sparkles,
  Tag,
  ExternalLink,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import SeoHead from '../components/SeoHead';
import ComingSoonBlogsBlur from '../components/ComingSoonBlogsBlur';
import { buildWhatsAppLink } from '../utils/whatsapp';
import { buildExternalBlogUrl, DEFAULT_COMMUNITY_BLOG_URL } from '../utils/blogLink';

const CATEGORIES = ['All', 'Plant Care Guides', 'Regional & NRI Guide', 'Lotus & Pond Care', 'Aquascaping Guides'];

export default function BlogPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { settings, account, requestBlogVisit } = useStore();
  const [posts, setPosts] = useState([]);
  const [singlePost, setSinglePost] = useState(null);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const [loading, setLoading] = useState(true);

  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${storeName}, I was reading your Aquascape Blog & Care Guides and wanted advice on plants/products!`
  );

  useEffect(() => {
    setLoading(true);
    if (slug) {
      fetch(`/api/blog/${encodeURIComponent(slug)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setSinglePost(d))
        .finally(() => setLoading(false));
    } else {
      setSinglePost(null);
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      if (cat !== 'All') qs.set('category', cat);
      fetch(`/api/blog?${qs.toString()}`)
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setPosts(Array.isArray(d) ? d : []))
        .finally(() => setLoading(false));
    }
  }, [slug, query, cat]);

  if (slug) {
    if (loading) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[#587266]">
          Loading article...
        </div>
      );
    }
    if (!singlePost) {
      return (
        <div className="mx-auto max-w-3xl px-4 py-12 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Article not found</h1>
          <Link to="/blog" className="neu-btn-primary inline-flex rounded-xl px-5 py-2.5 text-xs font-extrabold text-white">
            Back to Aquascape Blog
          </Link>
        </div>
      );
    }

    return (
      <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <SeoHead
          title={`${singlePost.title} — ${storeName} Blog`}
          description={singlePost.excerpt}
          canonicalPath={`/blog/${singlePost.slug}`}
          jsonLd={{
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            headline: singlePost.title,
            description: singlePost.excerpt,
            author: { '@type': 'Organization', name: singlePost.author_name || storeName },
            datePublished: singlePost.created_at,
            dateModified: singlePost.updated_at || singlePost.created_at,
            areaServed: ['IN', 'AE', 'QA'],
          }}
        />

        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0D5C46] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to All Aquascaping Articles
        </Link>

        <div className="rounded-3xl glass-card p-6 sm:p-10 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="rounded-full bg-[#E6F2EC] px-3 py-1 text-[#0D5C46]">{singlePost.category}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-3 py-1 text-sky-900">
              <Globe2 className="h-3 w-3" /> {singlePost.region_focus}
            </span>
          </div>

          <h1 className="font-display text-2xl font-bold leading-snug text-[#0B3B2E] sm:text-4xl">
            {singlePost.title}
          </h1>

          {singlePost.excerpt && (
            <p className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 text-sm font-medium text-[#355246]">
              {singlePost.excerpt}
            </p>
          )}

          {singlePost.cover_image && (
            <img
              src={singlePost.cover_image}
              alt={singlePost.title}
              className="max-h-96 w-full rounded-2xl object-cover"
            />
          )}

          <div className="whitespace-pre-line text-sm leading-relaxed text-[#1F3A2F] sm:text-base">
            {singlePost.content}
          </div>

          {singlePost.tags && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#E5ECE8]">
              {String(singlePost.tags)
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
                .map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-[#EFF7F3] px-2.5 py-1 text-[10px] font-bold text-[#355246]">
                    <Tag className="h-2.5 w-2.5" /> {tag}
                  </span>
                ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-4">
            <div className="text-xs text-[#065F46]">
              <p className="font-extrabold">Ready to set up your tank? 0% Payment Gateway Markup</p>
              <p>Build your cart on the storefront and send your itemized bill straight to WhatsApp (9619001470).</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/" className="neu-btn-primary rounded-xl px-4 py-2 text-xs font-extrabold text-white">
                Shop Plants →
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-extrabold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Ask on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <SeoHead
        title={`Aquascape Blog & Care Guides — ${storeName} (India, Dubai & Qatar NRIs)`}
        description="Aquarium plant care guides, low-tech aquascaping without CO2, miniature bowl lotus tips, and NRI India gifting & UAE/Qatar export compliance guides."
        canonicalPath="/blog"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Blog',
          name: `${storeName} Aquascape Blog`,
          description: 'SEO knowledge base for India aquatic plant hobbyists, Mumbai aquascapers, and Dubai/Qatar NRI orders.',
        }}
      />

      {/* Blog Hero */}
      <section className="rounded-3xl glass-card p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F2EC] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#0D5C46]">
              <BookOpen className="h-3.5 w-3.5" /> SEO &amp; AI-Discoverable Knowledge Hub
            </span>
            <h1 className="font-display text-2xl font-bold text-[#0B3B2E] sm:text-4xl">
              {storeName} Aquascaping Blog
            </h1>
            <p className="text-xs leading-relaxed text-[#436053] sm:text-sm">
              Practical plant care guides for Indian tap water, miniature lotus tips, and NRI shopping &amp; regional
              customs guidance for Mumbai, PAN India, Dubai (UAE), and Doha (Qatar). Indexed via{' '}
              <a href="/llms.txt" target="_blank" rel="noreferrer" className="font-bold text-[#0D5C46] underline">
                /llms.txt
              </a>{' '}
              and{' '}
              <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="font-bold text-[#0D5C46] underline">
                /sitemap.xml
              </a>
              .
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to="/" className="neu-btn rounded-xl border border-[#DCE7E1] px-4 py-2 text-xs font-extrabold text-[#0B3B2E]">
              ← Back to Store
            </Link>
            {(settings.external_blog_url || DEFAULT_COMMUNITY_BLOG_URL) && (
              <button
                type="button"
                onClick={() =>
                  requestBlogVisit({
                    href: buildExternalBlogUrl(settings.external_blog_url || DEFAULT_COMMUNITY_BLOG_URL, account),
                    internalPath: '/blog',
                    onNavigate: navigate,
                  })
                }
                className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
              >
                External Magazine <ExternalLink className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Regional & Compliance Banner */}
        <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs text-[#0C4A6E] space-y-1">
          <p className="font-extrabold flex items-center gap-1.5">
            <Globe2 className="h-4 w-4 text-[#0284C7]" />
            India PAN Dispatch + UAE (Dubai) &amp; Qatar NRI Compliance Note
          </p>
          <p className="leading-relaxed">
            <strong>Domestic India:</strong> Live aquarium plants, shrimp &amp; tools ship via Porter (Mumbai) &amp; express
            air / Shiprocket partners (dry goods &amp; plants where carrier-approved).{' '}
            <strong>Dubai, Abu Dhabi &amp; Qatar Hobbyists:</strong> Order effortlessly on WhatsApp for Indian family delivery or
            dry supplies; cross-border live plants &amp; animals require destination MOCCAE/Quarantine import permits + India PQIS phytosanitary certificates.
          </p>
        </div>

        {/* Search + Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  cat === c
                    ? 'bg-[#0B3B2E] text-white'
                    : 'border border-[#D4E2DA] bg-white text-[#2E4A3E] hover:bg-[#EFF7F3]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#5A7569]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search blog articles..."
              className="w-full rounded-xl border border-[#D4E2DA] bg-white pl-9 pr-3 py-2 text-xs font-semibold"
            />
          </div>
        </div>
      </section>

      {/* Articles Grid */}
      {loading ? (
        <div className="rounded-3xl glass-card p-10 text-center text-sm text-[#587266]">Loading articles...</div>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl glass-card p-10 text-center text-sm text-[#587266]">
          No articles matched your filter. Add or publish SEO articles anytime from Admin → Blog &amp; SEO!
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.id}
              onClick={() => navigate(`/blog/${post.slug}`)}
              className="group cursor-pointer rounded-3xl glass-card p-5 flex flex-col justify-between space-y-4 transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="space-y-2.5">
                {post.cover_image && (
                  <img
                    src={post.cover_image}
                    alt={post.title}
                    className="h-40 w-full rounded-2xl object-cover"
                  />
                )}
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span className="rounded-full bg-[#E6F2EC] px-2.5 py-0.5 text-[#0D5C46]">{post.category}</span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-sky-900">{post.region_focus}</span>
                </div>
                <h2 className="font-display text-lg font-bold leading-snug text-[#0B3B2E] group-hover:text-[#0D5C46]">
                  {post.title}
                </h2>
                <p className="text-xs leading-relaxed text-[#436053] line-clamp-3">{post.excerpt}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[#E5ECE8] pt-3 text-xs font-extrabold text-[#0D5C46]">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" /> Read Full Guide
                </span>
                <span>→</span>
              </div>
            </article>
          ))}
        </div>
      )}

      <ComingSoonBlogsBlur />
    </div>
  );
}
