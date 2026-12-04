import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, X, Plus, Minus } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductMedia from '../components/ProductMedia';
import { discountPercent, formatINR } from '../utils/whatsapp';

export default function SearchPage() {
  const { products, cart, addToCart, updateCartQty } = useStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category_name || '').toLowerCase().includes(q)
    );
  }, [products, query]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      {/* Search Bar Header (inspired by Rudraksha /search) */}
      <div className="flex items-center gap-3 rounded-2xl border border-[#D4E2DA] bg-white p-2 shadow-sm">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#11221B] hover:bg-[#EFF5F1]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <Search className="h-4 w-4 shrink-0 text-[#587266]" />

        <input
          autoFocus
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for plants, lotus, shrimp caves, fish food..."
          className="w-full bg-transparent text-sm font-medium text-[#11221B] placeholder:text-[#879E93] focus:outline-none"
        />

        {query && (
          <button
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#587266] hover:bg-[#EFF5F1]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-4 text-xs font-semibold text-[#5A7569]">
        Showing {results.length} {results.length === 1 ? 'item' : 'items'}
        {query ? ` for "${query}"` : ''}
      </p>

      {/* Compact Horizontal List Rows (matching Rudraksha Aquatics search results) */}
      <div className="mt-3 divide-y divide-[#E7EFEA] rounded-2xl border border-[#DCE7E1] bg-white shadow-xs">
        {results.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-bold text-[#11221B]">No matching plants or accessories found</p>
            <p className="mt-1 text-xs text-[#5A7569]">Try searching for "Lotus", "Snowflake", "Sword", or "Shrimp".</p>
          </div>
        ) : (
          results.map((p) => {
            const off = discountPercent(p.price, p.mrp);
            const cartItem = cart.find((i) => i.productId === p.id);

            return (
              <div key={p.id} className="flex items-center justify-between gap-4 p-4 hover:bg-[#FAFDFB]">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/product/${p.id}/${p.slug}`}
                    className="block text-sm font-bold text-[#11221B] hover:text-[#0D5C46]"
                  >
                    {p.name}
                  </Link>
                  {p.category_name && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#5A7569]">
                      {p.category_emoji} {p.category_name}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-baseline gap-2">
                    <span className="text-sm font-extrabold text-[#0B3B2E]">{formatINR(p.price)}</span>
                    {p.mrp && Number(p.mrp) > Number(p.price) && (
                      <span className="text-xs text-[#879E93] line-through">{formatINR(p.mrp)}</span>
                    )}
                    {off > 0 && <span className="text-xs font-extrabold text-[#15803D]">{off}% Off</span>}
                  </div>
                </div>

                <div className="flex shrink-0 flex-col items-center gap-2">
                  <Link to={`/product/${p.id}/${p.slug}`} className="h-20 w-20 overflow-hidden rounded-xl bg-[#EFF5F1]">
                    <ProductMedia images={p.images} videos={p.videos} alt={p.name} compact />
                  </Link>

                  {!p.in_stock ? (
                    <span className="rounded-lg bg-[#F1F5F3] px-2.5 py-1 text-[11px] font-bold text-[#6B8277]">
                      Out Of Stock
                    </span>
                  ) : cartItem ? (
                    <div className="flex items-center rounded-lg bg-[#0D5C46] text-white">
                      <button
                        onClick={() => updateCartQty(p.id, -1)}
                        aria-label={`Decrease quantity of ${p.name}`}
                        className="px-2 py-1"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-1.5 text-xs font-bold">{cartItem.qty}</span>
                      <button
                        onClick={() => updateCartQty(p.id, 1)}
                        aria-label={`Increase quantity of ${p.name}`}
                        className="px-2 py-1"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToCart(p, 1)}
                      className="rounded-lg border border-[#0D5C46] bg-[#EFF7F3] px-4 py-1 text-xs font-extrabold text-[#0D5C46] hover:bg-[#0D5C46] hover:text-white"
                    >
                      ADD
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
