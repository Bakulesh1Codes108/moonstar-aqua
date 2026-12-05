import React, { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function MiniBlogAccordion({
  customTitle = null,
  customContent = null,
  badge = 'Nursery Mini-Blog',
}) {
  const { settings } = useStore();
  const [isOpen, setIsOpen] = useState(false);

  const title =
    customTitle ||
    settings.mini_blog_title ||
    '🌿 Nursery Care Journal & Aquascaper Notes (Tap to Read)';
  const content =
    customContent ||
    settings.mini_blog_content ||
    'Every aquatic plant, lotus tuber & shrimp species leaves our Angel Aquarium Dahisar East nursery conditioned for Indian water parameters. Rinse gently in dechlorinated water before planting.';

  const previewLine = String(content).split('\n').find((l) => l.trim()) || '';

  return (
    <section
      aria-label="Minimized nursery blog"
      className="mt-10 rounded-3xl glass-card overflow-hidden transition-all"
    >
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-white/40 transition"
      >
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F2EC] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0D5C46]">
              <BookOpen className="h-3 w-3" /> {badge}
            </span>
            <span className="text-[11px] font-semibold text-[#5A7569]">
              {isOpen ? 'Click to minimize' : 'Minimized • Tap to read'}
            </span>
          </div>
          <h2 className="font-display text-base font-bold text-[#0B3B2E] sm:text-lg">{title}</h2>
          {!isOpen && previewLine && (
            <p className="truncate text-xs text-[#587266]">{previewLine}</p>
          )}
        </div>

        <span className="neu-btn inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#DCE7E1] px-3 py-2 text-xs font-extrabold text-[#0B3B2E]">
          {isOpen ? 'Minimize' : 'Open Blog'}
          <ChevronDown className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[#DCE7E1] bg-white/60 px-5 py-5 sm:px-7">
          <div className="space-y-3 whitespace-pre-line text-sm leading-relaxed text-[#2C463B]">
            {content}
          </div>
        </div>
      )}
    </section>
  );
}
