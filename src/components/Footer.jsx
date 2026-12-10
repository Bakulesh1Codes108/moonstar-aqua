import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Phone, Mail, MapPin, MessageCircle, ShieldCheck, BookOpen } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import MoonstarLogo from './MoonstarLogo';
import { isLocalOwnerHost } from '../utils/adminAccess';
import { trackCommunityEvent } from '../utils/community';
import { buildWhatsAppLink } from '../utils/whatsapp';
import { buildExternalBlogUrl, DEFAULT_COMMUNITY_BLOG_URL } from '../utils/blogLink';

export default function Footer() {
  const { settings, account, requestBlogVisit } = useStore();
  const navigate = useNavigate();
  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const resolvedBlogSetting =
    settings.external_blog_url === undefined ? DEFAULT_COMMUNITY_BLOG_URL : settings.external_blog_url;
  const externalBlogHref = resolvedBlogSetting ? buildExternalBlogUrl(resolvedBlogSetting, account) : '';
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${storeName}, I need help with an order.`
  );

  return (
    <footer className="mt-16 border-t border-[#D8E5DE] bg-[#0B2B22] text-[#E6F2EC]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <MoonstarLogo size={40} className="shrink-0 rounded-xl shadow-md ring-1 ring-white/15" />
            <h3 className="font-display text-base font-bold text-white">{storeName}</h3>
          </div>
          <p className="text-xs leading-relaxed text-[#B2CEC0]">
            {settings.about_us ||
              'Freshwater live aquatic plants, bowl lotus, shrimp habitats & aquascaping nutrition delivered across India.'}
          </p>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#7EE2B8]">Contact Us</h4>
          <ul className="space-y-2.5 text-xs text-[#D0E4DA]">
            <li>
              <a href={`tel:${settings.phone_number || '9619001470'}`} className="flex items-center gap-2 hover:text-white">
                <Phone className="h-3.5 w-3.5 text-[#7EE2B8]" />
                {settings.phone_number || '9619001470'}
              </a>
            </li>
            <li>
              <a href={waHref} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-white">
                <MessageCircle className="h-3.5 w-3.5 text-[#4ADE80]" />
                WhatsApp Order Desk
              </a>
            </li>
            <li>
              <a href={`mailto:${settings.email || 'hello@moonstaraqua.in'}`} className="flex items-center gap-2 hover:text-white">
                <Mail className="h-3.5 w-3.5 text-[#7EE2B8]" />
                {settings.email || 'hello@moonstaraqua.in'}
              </a>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#7EE2B8]">Visit Us</h4>
          <p className="flex items-start gap-2 text-xs leading-relaxed text-[#D0E4DA]">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7EE2B8]" />
            <span>
              {settings.address ||
                'Angel Aquarium, near Maruti Nagar, Ashokvan, Dahisar East, Mumbai - 400068'}
            </span>
          </p>
          <div className="flex flex-wrap gap-1.5 pt-2 text-[10px] font-bold text-[#A7F3D0]">
            <span className="rounded-md bg-white/10 px-2 py-0.5">WhatsApp Bill DM</span>
            <span className="rounded-md bg-white/10 px-2 py-0.5">Owner UPI on Chat</span>
            <Link to="/policy?tab=dpdp" className="rounded-md bg-emerald-500/20 px-2 py-0.5 hover:bg-emerald-500/35">
              🛡️ DPDP 2023 Compliant
            </Link>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#7EE2B8]">Store Links</h4>
          <ul className="space-y-2 text-xs text-[#D0E4DA]">
            <li>
              <Link to="/orders" className="hover:text-white">
                Track My Order
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => requestBlogVisit({ href: externalBlogHref, internalPath: '/blog', onNavigate: navigate })}
                className="inline-flex items-center gap-1 font-semibold text-[#FDE68A] hover:text-white text-left"
              >
                <BookOpen className="h-3.5 w-3.5" />
                {externalBlogHref ? 'Aquascaping Blog & Community →' : 'Aquascaping Blog & Guides →'}
              </button>
            </li>
            <li>
              <a
                href={settings.whatsapp_community_url || 'https://chat.whatsapp.com/GlpPCduoRi2G6O0Gr8ghzl'}
                target="_blank"
                rel="noreferrer"
                onClick={() => trackCommunityEvent('JOINED', window.location.pathname)}
                className="font-semibold text-[#4ADE80] hover:text-white"
              >
                Join WhatsApp Community
              </a>
            </li>
            <li>
              <Link to="/policy" className="hover:text-white">
                Shipping &amp; Payment Policy
              </Link>
            </li>
            <li>
              <Link to="/policy?tab=terms" className="hover:text-white">
                Terms &amp; Conditions
              </Link>
            </li>
            <li>
              <Link to="/policy?tab=livestock" className="hover:text-white">
                Live Fish, Shrimp &amp; Plant Terms
              </Link>
            </li>
            <li>
              <Link to="/policy?tab=dpdp" className="hover:text-white">
                DPDP 2023 Privacy &amp; Data Rights
              </Link>
            </li>
            {isLocalOwnerHost() && (
              <li>
                <Link to="/admin" className="inline-flex items-center gap-1.5 font-semibold text-[#7EE2B8] hover:text-white">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Owner Admin Panel
                </Link>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 bg-[#071F18] px-4 py-4 text-center text-[11px] text-[#9BBBAE]">
        © {new Date().getFullYear()} {storeName} • Direct WhatsApp Bill Checkout (9619001470)
      </div>
    </footer>
  );
}
