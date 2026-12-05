import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Plus, Pencil, Trash2, ExternalLink, Globe2, Save, Bot } from 'lucide-react';

const BLANK_POST = {
  title: '',
  slug: '',
  category: 'Plant Care Guides',
  region_focus: 'PAN India & NRIs (Dubai / Qatar)',
  tags: '',
  excerpt: '',
  content: '',
  published: true,
};

export default function AdminBlogTab({
  pin,
  adminSettings,
  setAdminSettings,
  onSaveSettings,
  showToast,
}) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(BLANK_POST);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/blog', { headers: { 'x-admin-pin': pin } });
      if (res.ok) setPosts(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pin) loadPosts();
  }, [pin]);

  const handleSubmitPost = async (e) => {
    e.preventDefault();
    const url = editingId ? `/api/admin/blog/${editingId}` : '/api/admin/blog';
    const method = editingId ? 'PUT' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not save article', 'error');
      return;
    }
    setForm(BLANK_POST);
    setEditingId(null);
    setFormOpen(false);
    await loadPosts();
    showToast(editingId ? 'Blog article updated!' : 'Blog article published to /blog & /sitemap.xml!');
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setForm({
      title: p.title || '',
      slug: p.slug || '',
      category: p.category || 'Plant Care Guides',
      region_focus: p.region_focus || 'PAN India & NRIs (Dubai / Qatar)',
      tags: p.tags || '',
      excerpt: p.excerpt || '',
      content: p.content || '',
      published: Boolean(p.published),
    });
    setFormOpen(true);
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete blog article "${p.title}"?`)) return;
    const res = await fetch(`/api/admin/blog/${p.id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await loadPosts();
      showToast('Blog article deleted');
    }
  };

  return (
    <div className="space-y-6">
      {/* AI Discovery & External Blog Decoupling Config */}
      <form
        onSubmit={onSaveSettings}
        className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[#0B3B2E]">
              <Bot className="h-5 w-5 text-[#0D5C46]" />
              Search + AI Agent SEO &amp; Modular Blog Settings
            </h2>
            <p className="text-xs text-[#587266]">
              Storefront, `/llms.txt`, `/api/catalog-feed.json`, and `/sitemap.xml` update automatically whenever you post articles or products.
            </p>
          </div>
          <button
            type="submit"
            className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
          >
            <Save className="h-3.5 w-3.5" /> Save SEO Settings
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
          <a href="/llms.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#EFF7F3] px-3 py-1.5 text-[#0D5C46] hover:underline">
            View /llms.txt <ExternalLink className="h-3 w-3" />
          </a>
          <a href="/api/catalog-feed.json" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#EFF7F3] px-3 py-1.5 text-[#0D5C46] hover:underline">
            View /api/catalog-feed.json <ExternalLink className="h-3 w-3" />
          </a>
          <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#EFF7F3] px-3 py-1.5 text-[#0D5C46] hover:underline">
            View /sitemap.xml <ExternalLink className="h-3 w-3" />
          </a>
          <a href="/robots.txt" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-lg bg-[#EFF7F3] px-3 py-1.5 text-[#0D5C46] hover:underline">
            View /robots.txt <ExternalLink className="h-3 w-3" />
          </a>
          <Link to="/blog" className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-amber-900 hover:underline">
            Open Public /blog Page →
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <div>
            <label className="mb-1 block font-bold text-[#355246]">
              External Separate Blog URL (Optional — leave blank to use built-in `/blog`)
            </label>
            <input
              type="url"
              placeholder="e.g. https://blog.moonstaraqua.in"
              value={adminSettings.external_blog_url || ''}
              onChange={(e) => setAdminSettings({ ...adminSettings, external_blog_url: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block font-bold text-[#355246]">SEO Geographic Focus Regions</label>
            <input
              type="text"
              value={adminSettings.seo_regions || ''}
              onChange={(e) => setAdminSettings({ ...adminSettings, seo_regions: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2"
            />
          </div>
        </div>
      </form>

      {/* Blog Composer & Posts List */}
      <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#0B3B2E]">
              <BookOpen className="h-4 w-4 text-[#0D5C46]" />
              Published &amp; Draft SEO Blog Articles ({posts.length})
            </h3>
            <p className="text-[11px] text-[#587266]">
              AI-ready publishing API: <code>POST /api/admin/blog</code> lets you or your AI writing assistant publish SEO posts anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(BLANK_POST);
              setFormOpen((v) => !v);
            }}
            className="neu-btn-primary inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {formOpen ? 'Close Editor' : 'Write New SEO Article'}
          </button>
        </div>

        {formOpen && (
          <form onSubmit={handleSubmitPost} className="rounded-2xl border border-[#CBE0D5] bg-[#FAFDFB] p-4 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="text"
                placeholder="Article Headline (SEO Title)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 font-bold"
              />
              <input
                type="text"
                placeholder="Region Focus (e.g. India & UAE Dubai NRIs)"
                value={form.region_focus}
                onChange={(e) => setForm({ ...form, region_focus: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2"
              />
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 font-semibold"
              >
                <option value="Plant Care Guides">Plant Care Guides</option>
                <option value="Regional & NRI Guide">Regional &amp; NRI Guide</option>
                <option value="Lotus & Pond Care">Lotus &amp; Pond Care</option>
                <option value="Aquascaping Guides">Aquascaping Guides</option>
              </select>
              <input
                type="text"
                placeholder="Tags (comma separated, e.g. anubias, mumbai, dubai)"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2"
              />
            </div>
            <input
              type="text"
              placeholder="Short Meta Excerpt (shown on search cards & sitemap)"
              value={form.excerpt}
              onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2"
            />
            <textarea
              required
              rows={6}
              placeholder="Full article body..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 leading-relaxed"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="flex items-center gap-2 font-bold text-[#0B3B2E]">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                  className="accent-[#0D5C46]"
                />
                Published live (visible in /blog, /sitemap.xml &amp; /llms.txt)
              </label>
              <button
                type="submit"
                className="neu-btn-primary rounded-xl px-5 py-2 font-extrabold text-white"
              >
                {editingId ? 'Save Article Changes' : 'Publish SEO Article'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <p className="text-xs text-[#5A7569]">Loading blog articles...</p>
        ) : (
          <div className="divide-y divide-[#EFF4F1]">
            {posts.map((p) => (
              <div key={p.id} className="flex flex-wrap items-start justify-between gap-3 py-3 text-xs">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/blog/${p.slug}`} className="font-extrabold text-[#0B3B2E] hover:underline">
                      {p.title}
                    </Link>
                    <span className="rounded-full bg-[#E6F2EC] px-2 py-0.5 text-[10px] font-bold text-[#0D5C46]">
                      {p.category}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-900">
                      <Globe2 className="h-2.5 w-2.5" /> {p.region_focus}
                    </span>
                  </div>
                  <p className="text-[#436053] line-clamp-2">{p.excerpt}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleEdit(p)}
                    aria-label={`Edit blog article ${p.title}`}
                    className="rounded-xl border border-[#DCE7E1] bg-white p-2 text-[#0B3B2E] hover:bg-[#EFF7F3]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    aria-label={`Delete blog article ${p.title}`}
                    className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
