import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Pencil,
  Trash2,
  Upload,
  Package,
  FolderTree,
  ClipboardList,
  Settings,
  LogOut,
  Lock,
  MessageCircle,
  ExternalLink,
  Check,
  X,
  ShieldCheck,
  RefreshCw,
  Bell,
  Send,
  FileText,
  Unlock,
  QrCode,
  Snowflake,
  Star,
  Sparkles,
  Users,
  BookOpen,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductMedia from '../components/ProductMedia';
import AdminCustomersTab from '../components/AdminCustomersTab';
import AdminReviewsTab from '../components/AdminReviewsTab';
import AdminBlogTab from '../components/AdminBlogTab';
import AdminPromoPopupCard from '../components/AdminPromoPopupCard';
import { isLocalOwnerHost } from '../utils/adminAccess';
import {
  buildFullCatalogWhatsAppText,
  buildWhatsAppLink,
  buildWhatsAppReceiptText,
  discountPercent,
  formatINR,
} from '../utils/whatsapp';

const ADMIN_PIN_KEY = 'lotus_admin_pin_session';

const EMPTY_FORM = {
  name: '',
  category_id: '',
  price: '',
  mrp: '',
  in_stock: true,
  stock_qty: 25,
  images: [],
  videos: [],
  tank_looks: [],
  description: '',
  care_notes: '',
  blog_article: '',
  featured: false,
  is_frozen: false,
  freeze_reason: '',
  is_best_seller: false,
  offer_badge: '',
  light_level: 'Low',
  co2_level: 'Low',
  difficulty: 'Easy',
  placement: 'Midground',
};

const EMPTY_PROMO = {
  title: '',
  subtitle: '',
  badge_text: 'FESTIVAL OFFER',
  discount_percent: 10,
  target_type: 'ALL',
  target_category_id: '',
  start_date: '',
  end_date: '',
  days_of_week: '0,1,2,3,4,5,6',
  start_time: '00:00',
  end_time: '23:59',
  enabled: true,
};

const WEEK_DAYS = [
  { id: '0', label: 'Sun' },
  { id: '1', label: 'Mon' },
  { id: '2', label: 'Tue' },
  { id: '3', label: 'Wed' },
  { id: '4', label: 'Thu' },
  { id: '5', label: 'Fri' },
  { id: '6', label: 'Sat' },
];

export default function AdminPage() {
  const { categories, products, settings, refreshStore, showToast } = useStore();
  const [pin, setPin] = useState(() => sessionStorage.getItem(ADMIN_PIN_KEY) || '');
  const [authed, setAuthed] = useState(false);
  const [localAllowed, setLocalAllowed] = useState(() => isLocalOwnerHost());
  const [pinInput, setPinInput] = useState('');
  const [tab, setTab] = useState('products');

  // Product modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [tankLookUrlInput, setTankLookUrlInput] = useState('');
  const [tankLookCaption, setTankLookCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [prodFilter, setProdFilter] = useState('');

  // Inline new category
  const [newCatName, setNewCatName] = useState('');
  const [newCatEmoji, setNewCatEmoji] = useState('🌿');

  // Orders, Customers, OTPs, Promotions & Settings
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [otps, setOtps] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [promoForm, setPromoForm] = useState(EMPTY_PROMO);
  const [adminSettings, setAdminSettings] = useState({});
  const [simDownResult, setSimDownResult] = useState(null);
  const [dpdpRequests, setDpdpRequests] = useState([]);
  const [dpdpVaultCount, setDpdpVaultCount] = useState(0);
  const [decryptedVault, setDecryptedVault] = useState(null);

  const verifyPin = async (candidate) => {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: candidate }),
    });
    if (res.ok) {
      sessionStorage.setItem(ADMIN_PIN_KEY, candidate);
      setPin(candidate);
      setAuthed(true);
      return true;
    }
    return false;
  };

  useEffect(() => {
    fetch('/api/admin/access-check')
      .then((r) => (r.ok ? r.json() : { allowed: false }))
      .then((d) => {
        const ok = Boolean(d?.allowed) && isLocalOwnerHost();
        setLocalAllowed(ok);
        if (ok && pin) {
          verifyPin(pin).then((valid) => {
            if (!valid) {
              sessionStorage.removeItem(ADMIN_PIN_KEY);
              setPin('');
            }
          });
        }
      })
      .catch(() => setLocalAllowed(false));
  }, []);

  const loadAdminData = async (activePin) => {
    const headers = { 'x-admin-pin': activePin };
    const [ordRes, custRes, setRes, otpRes, promoRes, dpdpRes] = await Promise.all([
      fetch('/api/admin/orders', { headers }),
      fetch('/api/admin/customers', { headers }),
      fetch('/api/admin/settings', { headers }),
      fetch('/api/admin/otps', { headers }),
      fetch('/api/admin/promotions', { headers }),
      fetch('/api/admin/dpdp/requests', { headers }),
    ]);
    if (ordRes.ok) setOrders(await ordRes.json());
    if (custRes.ok) setCustomers(await custRes.json());
    if (setRes.ok) setAdminSettings(await setRes.json());
    if (otpRes.ok) setOtps(await otpRes.json());
    if (promoRes.ok) setPromotions(await promoRes.json());
    if (dpdpRes.ok) {
      const dd = await dpdpRes.json();
      setDpdpRequests(dd.requests || []);
      setDpdpVaultCount(Number(dd.vault_count || 0));
    }
  };

  const handleProcessDpdpErasure = async (reqRow) => {
    if (
      !window.confirm(
        `Erase live PII for ${reqRow.phone || reqRow.email} across CRM/Reviews/Orders AND save an encrypted legal/tax compliance snapshot to vault?`
      )
    ) {
      return;
    }
    const res = await fetch('/api/admin/dpdp/process-erasure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
      body: JSON.stringify({ requestId: reqRow.id, phone: reqRow.phone, email: reqRow.email }),
    });
    const d = await res.json();
    if (res.ok) {
      await loadAdminData(pin);
      showToast(`Erased live PII & saved encrypted compliance archive (#${d.vault_count})`);
    } else {
      showToast(d.error || 'Could not process DPDP erasure', 'error');
    }
  };

  const handleExportDpdpVault = async () => {
    const res = await fetch('/api/admin/dpdp/vault-export', { headers: { 'x-admin-pin': pin } });
    if (!res.ok) return showToast('Export failed', 'error');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'moonstar-dpdp-encrypted-vault.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded encrypted AES-256-GCM vault for safe Google Drive / USB storage!');
  };

  const handleDecryptDpdpVault = async () => {
    const res = await fetch('/api/admin/dpdp/vault-decrypt', {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      const d = await res.json();
      setDecryptedVault(d.entries || []);
    }
  };

  useEffect(() => {
    if (authed && pin) {
      loadAdminData(pin);
    }
  }, [authed, pin]);

  useEffect(() => {
    if (!formOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setFormOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [formOpen]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const ok = await verifyPin(pinInput);
    if (!ok) {
      showToast('Incorrect Admin PIN', 'error');
    } else {
      showToast('Welcome to MoonStar Cart Aqua Admin');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_PIN_KEY);
    setPin('');
    setAuthed(false);
  };

  const openAddProduct = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ? String(categories[0].id) : '',
    });
    setFormOpen(true);
  };

  const openEditProduct = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category_id: p.category_id ? String(p.category_id) : '',
      price: String(p.price),
      mrp: p.mrp ? String(p.mrp) : '',
      in_stock: Boolean(p.in_stock),
      stock_qty: p.stock_qty ?? 25,
      images: p.images || [],
      videos: p.videos || [],
      tank_looks: Array.isArray(p.tank_looks) ? p.tank_looks : [],
      description: p.description || '',
      care_notes: p.care_notes || '',
      blog_article: p.blog_article || '',
      featured: Boolean(p.featured),
      is_frozen: Boolean(p.is_frozen),
      freeze_reason: p.freeze_reason || '',
      is_best_seller: Boolean(p.is_best_seller),
      offer_badge: p.offer_badge || '',
      light_level: p.light_level || 'Low',
      co2_level: p.co2_level || 'Low',
      difficulty: p.difficulty || 'Easy',
      placement: p.placement || 'Midground',
    });
    setFormOpen(true);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'x-admin-pin': pin },
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        if (data.kind === 'video') {
          setForm((prev) => ({ ...prev, videos: [...(prev.videos || []), data.url] }));
          showToast('Product video uploaded!');
        } else {
          setForm((prev) => ({ ...prev, images: [...prev.images, data.url] }));
          showToast('Product photo uploaded!');
        }
      } else {
        showToast(data.error || 'Upload failed', 'error');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const url = imageUrlInput.trim();
    if (!url) return;
    if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) {
      setForm((prev) => ({ ...prev, videos: [...(prev.videos || []), url] }));
    } else {
      setForm((prev) => ({ ...prev, images: [...prev.images, url] }));
    }
    setImageUrlInput('');
  };

  const handleTankLookUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { 'x-admin-pin': pin },
        body: fd,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        setForm((prev) => ({
          ...prev,
          tank_looks: [
            ...(prev.tank_looks || []),
            {
              url: data.url,
              type: data.kind === 'video' ? 'video' : 'image',
              caption: tankLookCaption.trim(),
            },
          ],
        }));
        setTankLookCaption('');
        showToast('Added tank look slide!');
      } else {
        showToast(data.error || 'Upload failed', 'error');
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleAddTankLookUrl = () => {
    const url = tankLookUrlInput.trim();
    if (!url) return;
    const isVid = /\.(mp4|webm|mov)(\?|$)/i.test(url);
    setForm((prev) => ({
      ...prev,
      tank_looks: [
        ...(prev.tank_looks || []),
        { url, type: isVid ? 'video' : 'image', caption: tankLookCaption.trim() },
      ],
    }));
    setTankLookUrlInput('');
    setTankLookCaption('');
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      category_id: form.category_id ? Number(form.category_id) : null,
      price: Number(form.price),
      mrp: form.mrp ? Number(form.mrp) : null,
      stock_qty: Number(form.stock_qty || 0),
    };

    const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Failed to save product', 'error');
      return;
    }

    showToast(editingId ? 'Product updated!' : 'New product added to storefront!');
    setFormOpen(false);
    await refreshStore();
  };

  const handleToggleStock = async (p) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ in_stock: !p.in_stock }),
    });
    if (res.ok) {
      await refreshStore();
      showToast(`${p.name} marked ${!p.in_stock ? 'In Stock' : 'Out of Stock'}`);
    }
  };

  const handleToggleFreeze = async (p) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ is_frozen: !p.is_frozen }),
    });
    if (res.ok) {
      await refreshStore();
      showToast(`${p.name} ${!p.is_frozen ? 'frozen (temporarily paused)' : 'unfrozen & live!'}`);
    }
  };

  const handleToggleBestSeller = async (p) => {
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ is_best_seller: !p.is_best_seller }),
    });
    if (res.ok) {
      await refreshStore();
      showToast(`${p.name} ${!p.is_best_seller ? 'pushed to Best Sellers!' : 'removed from Best Sellers'}`);
    }
  };

  const handleCreatePromo = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/promotions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(promoForm),
    });
    if (res.ok) {
      setPromoForm(EMPTY_PROMO);
      await Promise.all([loadAdminData(pin), refreshStore()]);
      showToast('Scheduled offer / festival campaign saved!');
    }
  };

  const handleTogglePromo = async (promo) => {
    const res = await fetch(`/api/admin/promotions/${promo.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ enabled: !promo.enabled }),
    });
    if (res.ok) {
      await Promise.all([loadAdminData(pin), refreshStore()]);
      showToast(`${promo.title} ${!promo.enabled ? 'activated' : 'paused'}`);
    }
  };

  const handleDeletePromo = async (promo) => {
    const res = await fetch(`/api/admin/promotions/${promo.id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await Promise.all([loadAdminData(pin), refreshStore()]);
      showToast('Promotion deleted');
    }
  };

  const handleDeleteProduct = async (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    const res = await fetch(`/api/admin/products/${p.id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await refreshStore();
      showToast('Product deleted');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ name: newCatName.trim(), emoji: newCatEmoji || '🌿' }),
    });
    if (res.ok) {
      setNewCatName('');
      await refreshStore();
      showToast('Category added!');
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"? Products will move to More Items.`)) return;
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': pin },
    });
    if (res.ok) {
      await refreshStore();
      showToast('Category deleted');
    }
  };

  const handleUpdateOrder = async (ordId, patch) => {
    const res = await fetch(`/api/admin/orders/${ordId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === ordId ? updated : o)));
      showToast(`Order #${updated.order_number} updated`);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify(adminSettings),
    });
    if (res.ok) {
      const updated = await res.json();
      setAdminSettings(updated);
      if (updated.admin_pin && updated.admin_pin !== pin) {
        sessionStorage.setItem(ADMIN_PIN_KEY, updated.admin_pin);
        setPin(updated.admin_pin);
      }
      await refreshStore();
      showToast('Store settings saved!');
    }
  };

  const handleTestTelegram = async () => {
    const res = await fetch('/api/admin/telegram/test', {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
    });
    const data = await res.json();
    if (res.ok) {
      showToast('Test reminder sent to your Telegram!');
    } else {
      showToast(data.error || 'Telegram test failed', 'error');
    }
  };

  const handleAutoDetectTelegram = async () => {
    const res = await fetch('/api/admin/telegram/auto-detect', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ botToken: adminSettings.telegram_bot_token || '' }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'Could not detect Chat ID', 'error');
      return;
    }
    setAdminSettings((prev) => ({ ...prev, telegram_chat_id: data.chat_id }));
    showToast(`Linked Telegram ${data.userLabel} (${data.chat_id})!`);
  };

  const handleSimulateDownAlert = async () => {
    const res = await fetch('/api/admin/telegram/simulate-down', {
      method: 'POST',
      headers: { 'x-admin-pin': pin },
    });
    const data = await res.json();
    if (res.ok) {
      setSimDownResult(data);
      showToast('Simulated False-Alarm DOWN alert generated!');
    } else {
      showToast(data.error || 'Could not trigger simulated DOWN alert', 'error');
    }
  };

  const handleTelegramReminder = async (orderId = null) => {
    const res = await fetch('/api/admin/telegram/remind', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': pin,
      },
      body: JSON.stringify({ orderId }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(orderId ? 'Order reminder sent to Telegram!' : 'Pending orders summary sent to Telegram!');
    } else {
      showToast(data.error || 'Could not send Telegram reminder', 'error');
    }
  };

  if (!localAllowed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
        <div className="rounded-3xl border border-[#DCE7E1] bg-white p-8 shadow-sm space-y-3">
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">404 — Page Not Found</h1>
          <p className="text-xs text-[#587266]">
            The page you requested does not exist on the public storefront.
          </p>
          <Link
            to="/"
            className="neu-btn-primary inline-flex rounded-xl px-5 py-2.5 text-xs font-extrabold text-white"
          >
            Back to MoonStar Cart Aqua
          </Link>
        </div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-3xl border border-[#DCE7E1] bg-white p-7 shadow-lg text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B3B2E] text-white">
            <Lock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Store Owner Admin</h1>
            <p className="mt-1 text-xs text-[#587266]">
              Restricted to local store host only — add plants, upload media, manage orders &amp; UPI settings.
            </p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-3 text-left">
            <label className="block text-xs font-bold text-[#355246]">Owner PIN</label>
            <input
              type="password"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter Owner PIN"
              autoFocus
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-4 py-2.5 text-sm font-semibold focus:border-[#0D5C46] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#0B3B2E] py-3 text-sm font-extrabold text-white hover:bg-[#0F513E]"
            >
              Unlock Admin Panel
            </button>
          </form>
        </div>
      </div>
    );
  }

  const filteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(prodFilter.trim().toLowerCase())
  );
  const previewOff = discountPercent(form.price, form.mrp);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 pb-20 sm:px-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white p-4 shadow-xs">
        <div>
          <h1 className="font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">
            Store Owner Dashboard
          </h1>
          <p className="text-xs text-[#587266]">
            {products.length} products • {categories.length} categories • {orders.length} orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={openAddProduct}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#0F513E]"
          >
            <Plus className="h-4 w-4" />
            Add New Product
          </button>

          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
              buildFullCatalogWhatsAppText(categories, products, settings, window.location.origin)
            )}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
          >
            <Send className="h-3.5 w-3.5" />
            Send Full Catalog
          </a>

          <Link
            to="/catalog"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3.5 py-2 text-xs font-bold text-[#11221B] hover:bg-[#EAF3EE]"
          >
            <FileText className="h-3.5 w-3.5" />
            PDF Catalog
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3.5 py-2 text-xs font-bold text-[#11221B] hover:bg-[#EAF3EE]"
          >
            View Store <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-bold text-[#B91C1C]"
          >
            <LogOut className="h-3.5 w-3.5" /> Lock
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'products', label: `Products (${products.length})`, icon: Package },
          { id: 'promotions', label: `Offers & Festivals (${promotions.length})`, icon: Sparkles },
          { id: 'categories', label: `Categories (${categories.length})`, icon: FolderTree },
          { id: 'orders', label: `Orders (${orders.length})`, icon: ClipboardList },
          { id: 'customers', label: `Customers (${customers.length})`, icon: Users },
          { id: 'reviews', label: 'Reviews & Accounts', icon: Star },
          { id: 'blog', label: 'Blog & AI SEO', icon: BookOpen },
          { id: 'otps', label: `OTP Desk (${otps.length})`, icon: ShieldCheck },
          { id: 'settings', label: 'Store & UPI Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                tab === t.id
                  ? 'bg-[#0B3B2E] text-white shadow-xs'
                  : 'border border-[#DCE7E1] bg-white text-[#2E4A3E] hover:bg-[#EFF7F3]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* PRODUCTS TAB */}
      {tab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={prodFilter}
              onChange={(e) => setProdFilter(e.target.value)}
              placeholder="Filter products by name..."
              className="w-full max-w-sm rounded-xl border border-[#D4E2DA] bg-white px-4 py-2 text-sm focus:border-[#0D5C46] focus:outline-none"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#DCE7E1] bg-white shadow-xs">
            <div className="divide-y divide-[#EFF4F1]">
              {filteredProducts.map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 p-4 hover:bg-[#FAFDFB]">
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#EFF5F1]">
                      <ProductMedia images={p.images} videos={p.videos} alt={p.name} compact />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-[#11221B]">{p.name}</p>
                      <p className="text-xs text-[#5A7569]">
                        {p.category_emoji} {p.category_name || 'Uncategorized'} •{' '}
                        <strong className="text-[#0B3B2E]">{formatINR(p.price)}</strong>
                        {p.mrp ? ` (MRP ${formatINR(p.mrp)})` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleToggleBestSeller(p)}
                      title="Toggle Best Seller"
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        p.is_best_seller
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'border border-[#DCE7E1] bg-white text-[#5A7569]'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${p.is_best_seller ? 'fill-[#D97706]' : ''}`} />
                      Best Seller
                    </button>

                    <button
                      onClick={() => handleToggleFreeze(p)}
                      title="Freeze / Pause product temporarily"
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        p.is_frozen
                          ? 'bg-sky-100 text-sky-900'
                          : 'border border-[#DCE7E1] bg-white text-[#5A7569]'
                      }`}
                    >
                      <Snowflake className="h-3 w-3" />
                      {p.is_frozen ? 'Frozen' : 'Freeze'}
                    </button>

                    <button
                      onClick={() => handleToggleStock(p)}
                      className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                        p.in_stock
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : 'bg-[#FEE2E2] text-[#B91C1C]'
                      }`}
                    >
                      {p.in_stock ? 'In Stock' : 'Out of Stock'}
                    </button>

                    <button
                      onClick={() => openEditProduct(p)}
                      className="rounded-xl border border-[#DCE7E1] p-2 text-[#0D5C46] hover:bg-[#EFF7F3]"
                      title="Edit product"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => handleDeleteProduct(p)}
                      className="rounded-xl border border-[#FECACA] p-2 text-[#B91C1C] hover:bg-[#FEF2F2]"
                      title="Delete product"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* OFFERS & FESTIVALS TAB */}
      {tab === 'promotions' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <AdminPromoPopupCard
            adminSettings={adminSettings}
            setAdminSettings={setAdminSettings}
            onSaveSettings={handleSaveSettings}
            promotions={promotions}
          />
          <form
            onSubmit={handleCreatePromo}
            className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 lg:col-span-5 h-fit"
          >
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B3B2E]">
                Schedule Offer / Festival Sale
              </h2>
              <p className="text-xs text-[#587266]">
                Auto-activates based on Indian dates, days of week, and IST timings.
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Offer / Festival Title *</label>
              <input
                required
                type="text"
                value={promoForm.title}
                onChange={(e) => setPromoForm({ ...promoForm, title: e.target.value })}
                placeholder="e.g. Diwali Aquascape Sale 🪔"
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Subtitle</label>
              <input
                type="text"
                value={promoForm.subtitle}
                onChange={(e) => setPromoForm({ ...promoForm, subtitle: e.target.value })}
                placeholder="Extra discount on best-selling live plants!"
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Badge Text</label>
                <input
                  type="text"
                  value={promoForm.badge_text}
                  onChange={(e) => setPromoForm({ ...promoForm, badge_text: e.target.value })}
                  placeholder="FESTIVAL OFFER"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Extra Discount (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={promoForm.discount_percent}
                  onChange={(e) => setPromoForm({ ...promoForm, discount_percent: e.target.value })}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Apply Offer To</label>
              <select
                value={promoForm.target_type}
                onChange={(e) => setPromoForm({ ...promoForm, target_type: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-sm font-semibold"
              >
                <option value="ALL">All Products</option>
                <option value="BEST_SELLERS">Best Sellers Only (★)</option>
                <option value="CATEGORY">Specific Category</option>
              </select>
            </div>

            {promoForm.target_type === 'CATEGORY' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Category</label>
                <select
                  value={promoForm.target_category_id}
                  onChange={(e) => setPromoForm({ ...promoForm, target_category_id: e.target.value })}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-sm"
                >
                  <option value="">Choose category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Start Date (Optional)</label>
                <input
                  type="date"
                  value={promoForm.start_date}
                  onChange={(e) => setPromoForm({ ...promoForm, start_date: e.target.value })}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">End Date (Optional)</label>
                <input
                  type="date"
                  value={promoForm.end_date}
                  onChange={(e) => setPromoForm({ ...promoForm, end_date: e.target.value })}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-[#355246]">Active Days of Week</label>
              <div className="flex flex-wrap gap-1.5">
                {WEEK_DAYS.map((d) => {
                  const selected = promoForm.days_of_week.split(',').includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => {
                        const list = promoForm.days_of_week.split(',').filter(Boolean);
                        const next = selected ? list.filter((x) => x !== d.id) : [...list, d.id];
                        setPromoForm({ ...promoForm, days_of_week: next.join(',') });
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                        selected ? 'bg-[#0B3B2E] text-white' : 'border border-[#D4E2DA] text-[#5A7569]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Start Time (IST)</label>
                <input
                  type="time"
                  value={promoForm.start_time}
                  onChange={(e) => setPromoForm({ ...promoForm, start_time: e.target.value })}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">End Time (IST)</label>
                <input
                  type="time"
                  value={promoForm.end_time}
                  onChange={(e) => setPromoForm({ ...promoForm, end_time: e.target.value })}
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#0B3B2E] py-2.5 text-xs font-extrabold text-white hover:bg-[#0F513E]"
            >
              + Create Scheduled Offer
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {promotions.map((pr) => (
              <div
                key={pr.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white p-4 shadow-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        pr.active_now
                          ? 'bg-[#DCFCE7] text-[#15803D]'
                          : pr.enabled
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#F1F5F3] text-[#6B8277]'
                      }`}
                    >
                      {pr.active_now ? '● ACTIVE NOW' : pr.enabled ? '🕒 Scheduled' : 'Paused'}
                    </span>
                    <span className="rounded-md bg-[#EFF7F3] px-2 py-0.5 text-[10px] font-extrabold text-[#0D5C46]">
                      {pr.discount_percent}% OFF • {pr.target_type}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-[#0B3B2E]">{pr.title}</p>
                  <p className="text-[11px] text-[#587266]">
                    IST {pr.start_time}–{pr.end_time}
                    {pr.start_date || pr.end_date ? ` • Dates: ${pr.start_date || 'Any'} to ${pr.end_date || 'Any'}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTogglePromo(pr)}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold ${
                      pr.enabled
                        ? 'border border-[#D4E2DA] bg-[#FAFDFB] text-[#355246]'
                        : 'bg-[#0D5C46] text-white'
                    }`}
                  >
                    {pr.enabled ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDeletePromo(pr)}
                    aria-label={`Delete ${pr.title}`}
                    className="rounded-xl border border-[#FECACA] p-2 text-[#B91C1C] hover:bg-[#FEF2F2]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CATEGORIES TAB */}
      {tab === 'categories' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddCategory}
            className="rounded-2xl border border-[#DCE7E1] bg-white p-5 space-y-4 lg:col-span-5 h-fit"
          >
            <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Add New Category</h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatEmoji}
                onChange={(e) => setNewCatEmoji(e.target.value)}
                className="w-16 rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-center text-lg"
                placeholder="🪷"
              />
              <input
                required
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Category name (e.g. Tissue Culture)"
                className="flex-1 rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#0B3B2E] py-2.5 text-xs font-extrabold text-white hover:bg-[#0F513E]"
            >
              + Create Category
            </button>
          </form>

          <div className="rounded-2xl border border-[#DCE7E1] bg-white divide-y divide-[#EFF4F1] lg:col-span-7">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-xl">{c.emoji || '🌿'}</span>
                  <div>
                    <p className="text-sm font-bold text-[#11221B]">{c.name}</p>
                    <p className="text-[11px] text-[#5A7569]">
                      {products.filter((p) => p.category_id === c.id).length} products
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleDeleteCategory(c)}
                  className="rounded-lg p-2 text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white p-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">Order Management &amp; Reminders</h2>
              <p className="text-xs text-[#587266]">
                Send payment/receipt links to customers via WhatsApp or trigger packing reminders to your Telegram.
              </p>
            </div>
            <button
              onClick={() => handleTelegramReminder(null)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0284C7] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0369A1]"
            >
              <Bell className="h-4 w-4" />
              Send Pending Summary to Telegram
            </button>
          </div>
          {orders.map((ord) => {
            const receiptMsg = buildWhatsAppReceiptText(ord, settings, window.location.origin);
            const customerWaLink = buildWhatsAppLink(ord.customer_phone, receiptMsg);

            return (
              <div key={ord.id} className="rounded-2xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-[#0B3B2E]">Order #{ord.order_number}</h3>
                      <Link
                        to={`/order-status/${ord.short_code}`}
                        className="text-xs font-bold text-[#0D5C46] underline"
                      >
                        /order-status/{ord.short_code}
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          ord.wa_verified
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {ord.wa_verified ? 'QR Unlocked (Human Verified)' : 'QR Locked (Awaiting WA)'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4F6B5E]">
                      <strong>{ord.customer_name}</strong> ({ord.customer_phone}) —{' '}
                      {[ord.address_line, ord.city, ord.state, ord.pincode].filter(Boolean).join(', ')}
                    </p>
                    {ord.utr_number && (
                      <p className="mt-1 inline-block rounded-lg bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-extrabold text-[#B45309]">
                        Customer Submitted UTR: {ord.utr_number}
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="text-lg font-extrabold text-[#0B3B2E]">{formatINR(ord.grand_total)}</p>
                    <p className="text-[11px] text-[#5A7569]">{ord.payment_method}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#F6F9F7] p-3 text-xs text-[#2E4A3E]">
                  {(ord.items || []).map((i, idx) => (
                    <span key={idx} className="mr-3 inline-block font-semibold">
                      • {i.qty}× {i.name} ({formatINR(i.price * i.qty)})
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EFF4F1]">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={ord.order_status}
                      onChange={(e) => handleUpdateOrder(ord.id, { order_status: e.target.value })}
                      className="rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-1.5 text-xs font-bold text-[#11221B]"
                    >
                      {['PLACED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
                        <option key={s} value={s}>
                          Order: {s}
                        </option>
                      ))}
                    </select>

                    <select
                      value={ord.payment_status}
                      onChange={(e) => handleUpdateOrder(ord.id, { payment_status: e.target.value })}
                      className="rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-1.5 text-xs font-bold text-[#11221B]"
                    >
                      {['UNPAID', 'VERIFICATION_PENDING', 'PAID'].map((s) => (
                        <option key={s} value={s}>
                          Payment: {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => handleUpdateOrder(ord.id, { wa_verified: !ord.wa_verified })}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                        ord.wa_verified
                          ? 'border border-[#D4E2DA] bg-[#F6F9F7] text-[#355246] hover:bg-[#FEE2E2] hover:text-[#B91C1C]'
                          : 'bg-[#D97706] text-white hover:bg-[#B45309]'
                      }`}
                    >
                      {ord.wa_verified ? (
                        <>
                          <QrCode className="h-3.5 w-3.5" /> Lock UPI QR
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5" /> Human Verified — Unlock UPI QR
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => handleTelegramReminder(ord.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-3.5 py-2 text-xs font-extrabold text-[#0369A1] hover:bg-[#E0F2FE]"
                    >
                      <Bell className="h-3.5 w-3.5" />
                      Remind on Telegram
                    </button>

                    <a
                      href={customerWaLink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Send Receipt to Customer on WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CUSTOMERS CRM TAB */}
      {tab === 'customers' && (
        <AdminCustomersTab
          customers={customers}
          pin={pin}
          storeName={settings.store_name || 'MoonStar Cart Aqua'}
          onRefresh={loadAdminData}
          showToast={showToast}
        />
      )}

      {/* REVIEWS, TRUST RATINGS & VERIFIED ACCOUNTS TAB */}
      {tab === 'reviews' && (
        <AdminReviewsTab
          pin={pin}
          adminSettings={adminSettings}
          setAdminSettings={setAdminSettings}
          onSaveSettings={handleSaveSettings}
          showToast={showToast}
        />
      )}

      {/* BLOG & AI SEO TAB */}
      {tab === 'blog' && (
        <AdminBlogTab
          pin={pin}
          adminSettings={adminSettings}
          setAdminSettings={setAdminSettings}
          onSaveSettings={handleSaveSettings}
          showToast={showToast}
        />
      )}

      {/* OTP DESK TAB */}
      {tab === 'otps' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE7E1] bg-white p-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B3B2E]">
                Free Customer Phone OTP Desk
              </h2>
              <p className="text-xs text-[#587266]">
                When using Free WhatsApp-Assisted OTP mode, tap "Send OTP on WhatsApp" to send the code to the customer for ₹0.
              </p>
            </div>
            <button
              onClick={() => loadAdminData(pin)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3.5 py-2 text-xs font-bold text-[#0B3B2E] hover:bg-[#EAF3EE]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#DCE7E1] bg-white divide-y divide-[#EFF4F1]">
            {otps.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#5A7569]">No OTP requests yet.</div>
            ) : (
              otps.map((o) => {
                const otpWaText = `Hi! Your ${
                  settings.store_name || 'MoonStar Cart Aqua'
                } verification OTP is *${o.code}*. Valid for 5 minutes.`;
                const sendOtpWa = buildWhatsAppLink(o.phone, otpWaText);
                const expired = Date.now() > Number(o.expires_at);

                return (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="text-sm font-extrabold text-[#0B3B2E]">
                        +91 {o.phone}{' '}
                        <span className="ml-2 rounded-lg bg-[#EFF7F3] px-2.5 py-0.5 font-mono text-sm font-black text-[#0D5C46]">
                          {o.code}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#5A7569]">
                        {o.verified ? 'Verified ✓' : expired ? 'Expired' : 'Active (5 min)'} • {o.created_at}
                      </p>
                    </div>

                    <a
                      href={sendOtpWa}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Send OTP on WhatsApp
                    </a>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* SETTINGS TAB */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-[#DCE7E1] bg-white p-6 shadow-xs space-y-5 max-w-3xl"
        >
          <h2 className="font-display text-xl font-bold text-[#0B3B2E]">Store, Delivery &amp; Direct UPI Settings</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Store Name</label>
              <input
                type="text"
                value={adminSettings.store_name || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, store_name: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="block text-xs font-bold text-[#355246]">WhatsApp Number (with 91)</label>
                <a
                  href={buildWhatsAppLink(
                    adminSettings.whatsapp_number || '919619001470',
                    buildWhatsAppReceiptText(
                      orders[0] || {
                        order_number: '14371973',
                        short_code: 'tcupUItf',
                        grand_total: 340,
                        delivery_charge: 190,
                        items: [{ name: 'Water Primrose', qty: 1, price: 50 }],
                      },
                      adminSettings,
                      window.location.origin
                    )
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-extrabold text-[#15803D] underline"
                >
                  Test WhatsApp on {adminSettings.whatsapp_number || '919619001470'} →
                </a>
              </div>
              <input
                type="text"
                value={adminSettings.whatsapp_number || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, whatsapp_number: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Direct UPI ID (for Pay Online QR)</label>
              <input
                type="text"
                value={adminSettings.upi_id || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, upi_id: e.target.value })}
                placeholder="yourname@okaxis"
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">UPI Payee Display Name</label>
              <input
                type="text"
                value={adminSettings.upi_name || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, upi_name: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Delivery Charge (₹)</label>
              <input
                type="number"
                value={adminSettings.delivery_charge || '190'}
                onChange={(e) => setAdminSettings({ ...adminSettings, delivery_charge: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Free Delivery Above (₹, 0 = disabled)</label>
              <input
                type="number"
                value={adminSettings.free_delivery_above || '0'}
                onChange={(e) => setAdminSettings({ ...adminSettings, free_delivery_above: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Phone Number</label>
              <input
                type="text"
                value={adminSettings.phone_number || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, phone_number: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">
                WhatsApp Community Invite Link (Header &amp; Scroll Pop-In)
              </label>
              <input
                type="url"
                value={adminSettings.whatsapp_community_url || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, whatsapp_community_url: e.target.value })
                }
                placeholder="https://chat.whatsapp.com/..."
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Admin PIN</label>
              <input
                type="text"
                value={adminSettings.admin_pin || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, admin_pin: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#355246]">Store Tagline</label>
            <textarea
              rows={2}
              value={adminSettings.store_tagline || ''}
              onChange={(e) => setAdminSettings({ ...adminSettings, store_tagline: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#355246]">Store Address</label>
            <input
              type="text"
              value={adminSettings.address || ''}
              onChange={(e) => setAdminSettings({ ...adminSettings, address: e.target.value })}
              className="w-full rounded-xl border border-[#D4E2DA] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3.5 py-2.5 text-xs font-bold text-[#355246]">
            Prepaid-Only Store Policy Active (Cash on Delivery removed to protect live aquatic plants).
          </div>

          {/* Customizable Store Headers & Operational Pause Banner (anubias.in style) */}
          <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">
              Customizable Store Headers &amp; Order Pause Banner
            </h3>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">
                Custom Top Announcement Header (Optional — leave blank for auto active offer + shipping text)
              </label>
              <input
                type="text"
                value={adminSettings.top_promo_header_text || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, top_promo_header_text: e.target.value })
                }
                placeholder="e.g. 🌱 Monsoon Sale Live! Free Shipping above ₹999 across India"
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-[#92400E]">
              <input
                type="checkbox"
                checked={String(adminSettings.store_paused || 'false') === 'true'}
                onChange={(e) =>
                  setAdminSettings({
                    ...adminSettings,
                    store_paused: e.target.checked ? 'true' : 'false',
                  })
                }
                className="accent-[#D97706]"
              />
              Show Store "Orders Are Paused" Top Header Banner
            </label>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Pause Header Message</label>
              <textarea
                rows={2}
                value={adminSettings.pause_banner_text || ''}
                onChange={(e) => setAdminSettings({ ...adminSettings, pause_banner_text: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Free Gifts & 3-Tier Cart Rewards Settings */}
          <div className="rounded-2xl border border-[#CBE0D5] bg-[#EFF7F3] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">
              Free Gifts &amp; "Spend More to Unlock" Cart Rewards
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Free Plant Gift Threshold (₹)</label>
                <input
                  type="number"
                  value={adminSettings.free_gift_threshold || '600'}
                  onChange={(e) => setAdminSettings({ ...adminSettings, free_gift_threshold: e.target.value })}
                  className="w-full rounded-xl border border-[#CBE0D5] bg-white px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Free Gift Name</label>
                <input
                  type="text"
                  value={adminSettings.free_gift_name || ''}
                  onChange={(e) => setAdminSettings({ ...adminSettings, free_gift_name: e.target.value })}
                  className="w-full rounded-xl border border-[#CBE0D5] bg-white px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">VIP Bonus Threshold (₹)</label>
                <input
                  type="number"
                  value={adminSettings.vip_bonus_threshold || '1500'}
                  onChange={(e) => setAdminSettings({ ...adminSettings, vip_bonus_threshold: e.target.value })}
                  className="w-full rounded-xl border border-[#CBE0D5] bg-white px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">VIP Bonus Name</label>
                <input
                  type="text"
                  value={adminSettings.vip_bonus_name || ''}
                  onChange={(e) => setAdminSettings({ ...adminSettings, vip_bonus_name: e.target.value })}
                  className="w-full rounded-xl border border-[#CBE0D5] bg-white px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Gift Wrap Add-On Fee (₹)</label>
                <input
                  type="number"
                  value={adminSettings.gift_wrap_fee || '99'}
                  onChange={(e) => setAdminSettings({ ...adminSettings, gift_wrap_fee: e.target.value })}
                  className="w-full rounded-xl border border-[#CBE0D5] bg-white px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Phone OTP Verification Settings */}
          <div className="rounded-2xl border border-[#DCE7E1] bg-[#F7FAF8] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">Phone OTP Verification Settings</h3>

            <label className="flex items-center gap-2 text-xs font-bold text-[#355246]">
              <input
                type="checkbox"
                checked={String(adminSettings.otp_required_checkout || 'true') === 'true'}
                onChange={(e) =>
                  setAdminSettings({
                    ...adminSettings,
                    otp_required_checkout: e.target.checked ? 'true' : 'false',
                  })
                }
                className="accent-[#0D5C46]"
              />
              Require Mobile OTP verification before placing order at Checkout
            </label>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">OTP Delivery Mode</label>
              <select
                value={adminSettings.otp_provider || 'free_screen'}
                onChange={(e) => setAdminSettings({ ...adminSettings, otp_provider: e.target.value })}
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-sm font-semibold"
              >
                <option value="free_screen">Free Instant OTP (₹0 — shows code on screen)</option>
                <option value="whatsapp_assist">
                  Free WhatsApp-Assisted OTP (₹0 — send via Admin OTP Desk)
                </option>
                <option value="fast2sms">Fast2SMS Automated SMS (API Key required)</option>
                <option value="webhook">Custom Webhook (Telegram / n8n / Bot Relay)</option>
              </select>
            </div>

            {adminSettings.otp_provider === 'fast2sms' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Fast2SMS API Key</label>
                <input
                  type="password"
                  value={adminSettings.fast2sms_api_key || ''}
                  onChange={(e) => setAdminSettings({ ...adminSettings, fast2sms_api_key: e.target.value })}
                  placeholder="Paste your Fast2SMS authorization key"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-sm"
                />
              </div>
            )}

            {adminSettings.otp_provider === 'webhook' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">OTP Webhook URL</label>
                <input
                  type="url"
                  value={adminSettings.otp_webhook_url || ''}
                  onChange={(e) => setAdminSettings({ ...adminSettings, otp_webhook_url: e.target.value })}
                  placeholder="https://your-webhook-url/send-otp"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-sm"
                />
              </div>
            )}
          </div>

          {/* Telegram Bot Owner Alerts & Reminders (100% Free Forever) */}
          <div className="rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0C4A6E]">
                  <Bell className="h-4 w-4 text-[#0284C7]" />
                  Telegram Bot Up/Down &amp; Store Control (100% Free)
                </h3>
                <p className="text-[11px] text-[#0369A1]">
                  Create a free bot with <strong>@BotFather</strong>, message <code>/start</code> to your bot on Telegram,
                  then click <strong>Auto-Detect Chat ID</strong>. Commands from Telegram:{' '}
                  <code>/status</code>, <code>/testdown</code>, <code>/downonly</code>, <code>/allalerts</code>, <code>/pause</code>, <code>/resume</code>.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleAutoDetectTelegram}
                  className="rounded-xl border border-[#0284C7] bg-white px-3 py-2 text-xs font-extrabold text-[#0369A1] hover:bg-sky-50"
                >
                  Auto-Detect Chat ID
                </button>
                <button
                  type="button"
                  onClick={handleTestTelegram}
                  className="rounded-xl bg-[#0284C7] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#0369A1]"
                >
                  Test Connected Bot
                </button>
                <button
                  type="button"
                  onClick={handleSimulateDownAlert}
                  className="rounded-xl bg-[#B91C1C] px-3 py-2 text-xs font-extrabold text-white hover:bg-[#991B1B]"
                >
                  Simulate False DOWN Alert
                </button>
              </div>
            </div>

            {simDownResult && (
              <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3.5 text-xs space-y-2">
                <p className="font-extrabold text-[#991B1B]">
                  🚨 Simulated False-Alarm DOWN Message Preview
                </p>
                <pre className="whitespace-pre-wrap rounded-lg bg-white p-2.5 font-mono text-[11px] text-[#7F1D1D] border border-[#FECACA]">
                  {simDownResult.simulated_plain}
                </pre>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7F1D1D]">
                  <span>
                    Telegram: <strong>{simDownResult.sent_to?.telegram ? 'Sent LIVE ✓' : 'Preview only (connect Bot Token + Chat ID to auto-send)'}</strong> •{' '}
                    WhatsApp API: <strong>{simDownResult.sent_to?.whatsapp_callmebot ? 'Sent LIVE ✓' : 'Preview ready'}</strong>
                  </span>
                  <a
                    href={simDownResult.manual_whatsapp_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-extrabold text-[#15803D] underline"
                  >
                    Preview in WhatsApp →
                  </a>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#0C4A6E]">Telegram Bot Token</label>
                <input
                  type="password"
                  value={adminSettings.telegram_bot_token || ''}
                  onChange={(e) => setAdminSettings({ ...adminSettings, telegram_bot_token: e.target.value })}
                  placeholder="123456789:ABCdef..."
                  className="w-full rounded-xl border border-[#BAE6FD] bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#0C4A6E]">Your Telegram Chat ID</label>
                <input
                  type="text"
                  value={adminSettings.telegram_chat_id || ''}
                  onChange={(e) => setAdminSettings({ ...adminSettings, telegram_chat_id: e.target.value })}
                  placeholder="Send /start to bot & click Auto-Detect"
                  className="w-full rounded-xl border border-[#BAE6FD] bg-white px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-extrabold text-rose-900">
                <input
                  type="checkbox"
                  checked={String(adminSettings.telegram_down_only || 'false') === 'true'}
                  onChange={(e) =>
                    setAdminSettings({
                      ...adminSettings,
                      telegram_down_only: e.target.checked ? 'true' : 'false',
                    })
                  }
                  className="accent-rose-700"
                />
                ONLY Critical UP/DOWN Alerts on Telegram (Mute Orders &amp; OTPs)
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-[#0C4A6E]">
                <input
                  type="checkbox"
                  checked={String(adminSettings.telegram_notify_orders || 'true') === 'true'}
                  onChange={(e) =>
                    setAdminSettings({
                      ...adminSettings,
                      telegram_notify_orders: e.target.checked ? 'true' : 'false',
                    })
                  }
                  className="accent-[#0284C7]"
                />
                Alert on New Orders
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-[#0C4A6E]">
                <input
                  type="checkbox"
                  checked={String(adminSettings.telegram_notify_utr || 'true') === 'true'}
                  onChange={(e) =>
                    setAdminSettings({
                      ...adminSettings,
                      telegram_notify_utr: e.target.checked ? 'true' : 'false',
                    })
                  }
                  className="accent-[#0284C7]"
                />
                Alert on UPI UTR Payment
              </label>

              <label className="flex items-center gap-2 text-xs font-bold text-[#0C4A6E]">
                <input
                  type="checkbox"
                  checked={String(adminSettings.telegram_notify_otp || 'true') === 'true'}
                  onChange={(e) =>
                    setAdminSettings({
                      ...adminSettings,
                      telegram_notify_otp: e.target.checked ? 'true' : 'false',
                    })
                  }
                  className="accent-[#0284C7]"
                />
                Alert on OTP Requests
              </label>
            </div>
          </div>

          {/* WhatsApp QR Gate & UPI Split Pay Settings */}
          <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#92400E]">
              WhatsApp Human-Verify QR Gate &amp; UPI Split Pay (&gt; ₹2,000)
            </h3>

            <label className="flex items-center gap-2 text-xs font-bold text-[#78350F]">
              <input
                type="checkbox"
                checked={String(adminSettings.require_human_wa_before_qr || 'true') === 'true'}
                onChange={(e) =>
                  setAdminSettings({
                    ...adminSettings,
                    require_human_wa_before_qr: e.target.checked ? 'true' : 'false',
                  })
                }
                className="accent-[#D97706]"
              />
              Verify real human on WhatsApp before unlocking UPI QR Code on new orders
            </label>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#78350F]">
                  Enable UPI Split Pay Above (₹)
                </label>
                <input
                  type="number"
                  value={adminSettings.upi_split_threshold || '2000'}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, upi_split_threshold: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#FCD34D] bg-white px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#78350F]">
                  Max Amount Per Split Part (₹)
                </label>
                <input
                  type="number"
                  value={adminSettings.upi_split_part_max || '1999'}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, upi_split_part_max: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#FCD34D] bg-white px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Free Email Discount Verification Settings */}
          <div className="rounded-2xl border border-[#CBE0D5] bg-[#F4FAF7] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">
              Free Email Verification Discount (Brevo / Resend / Free Mode)
            </h3>
            <p className="text-[11px] text-[#436053]">
              Reward customers with an extra discount when they verify their email. Use <strong>Free Screen Mode</strong> (₹0) or plug in a free{' '}
              <strong>Brevo</strong> (300 emails/day free) or <strong>Resend</strong> (100 emails/day free) key.
            </p>

            <label className="flex items-center gap-2 text-xs font-bold text-[#0B3B2E]">
              <input
                type="checkbox"
                checked={String(adminSettings.email_discount_enabled || 'true') === 'true'}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, email_discount_enabled: e.target.checked ? 'true' : 'false' })
                }
                className="accent-[#0D5C46]"
              />
              Enable Email Verification Discount at Checkout
            </label>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Discount (%)</label>
                <input
                  type="number"
                  min="1"
                  max="30"
                  value={adminSettings.email_discount_percent || '5'}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, email_discount_percent: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-sm font-bold"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Free Email Provider</label>
                <select
                  value={adminSettings.email_provider || 'free_screen'}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, email_provider: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs font-bold"
                >
                  <option value="free_screen">Free Instant Code (₹0, no API key)</option>
                  <option value="brevo">Brevo Free API (300 emails/day Free)</option>
                  <option value="resend">Resend Free API (100 emails/day Free)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Sender Email</label>
                <input
                  type="email"
                  value={adminSettings.email_sender_from || ''}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, email_sender_from: e.target.value })
                  }
                  placeholder="hello@moonstaraqua.in"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                />
              </div>
            </div>

            {adminSettings.email_provider === 'brevo' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Brevo API v3 Key</label>
                <input
                  type="password"
                  value={adminSettings.brevo_api_key || ''}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, brevo_api_key: e.target.value })
                  }
                  placeholder="xkeysib-..."
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                />
              </div>
            )}

            {adminSettings.email_provider === 'resend' && (
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Resend API Key</label>
                <input
                  type="password"
                  value={adminSettings.resend_api_key || ''}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, resend_api_key: e.target.value })
                  }
                  placeholder="re_..."
                  className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                />
              </div>
            )}
          </div>

          {/* 24x7 Down Alert on WhatsApp 9619001470 */}
          <div className="rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#065F46]">
              24x7 Up/Down Alert on WhatsApp (9619001470 via Free CallMeBot)
            </h3>
            <p className="text-[11px] leading-relaxed text-[#047857]">
              To receive free automatic WhatsApp alerts when the site drops: send{' '}
              <code>I allow callmebot to send me messages</code> to CallMeBot (<strong>+34 644 66 32 62</strong> on WhatsApp)
              and paste the free API key below. Your 24x7 script also sends Telegram &amp; Mac notifications automatically.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#065F46]">WhatsApp Alert Number (91...)</label>
                <input
                  type="text"
                  value={adminSettings.down_alert_whatsapp_number || '919619001470'}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, down_alert_whatsapp_number: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#86EFAC] bg-white px-3.5 py-2 text-xs font-bold"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#065F46]">CallMeBot Free API Key (Optional)</label>
                <input
                  type="password"
                  value={adminSettings.callmebot_apikey || ''}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, callmebot_apikey: e.target.value })
                  }
                  placeholder="Paste CallMeBot API key"
                  className="w-full rounded-xl border border-[#86EFAC] bg-white px-3.5 py-2 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Customizable Checkout Livestock Terms & DPDP 2023 Notice */}
          <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">
              Live Fishes, Shrimps, Snails &amp; Plants Terms + DPDP 2023 Notice
            </h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Terms Section Title</label>
              <input
                type="text"
                value={adminSettings.checkout_live_terms_title || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, checkout_live_terms_title: e.target.value })
                }
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">
                Terms &amp; Conditions Text (Editable anytime — shown at Checkout &amp; Policies)
              </label>
              <textarea
                rows={5}
                value={adminSettings.checkout_live_terms_text || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, checkout_live_terms_text: e.target.value })
                }
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">
                India DPDP Act 2023 Data Officer &amp; Compliance Notice
              </label>
              <textarea
                rows={2}
                value={adminSettings.dpdp_grievance_text || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, dpdp_grievance_text: e.target.value })
                }
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>

            <div className="rounded-xl border border-[#CBE0D5] bg-white p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-extrabold text-[#0B3B2E]">
                    DPDP 2023 Encrypted Compliance Vault (AES-256-GCM • ₹0 Cold Backup)
                  </p>
                  <p className="text-[11px] text-[#587266]">
                    When erasing customer data, personal PII is wiped from live CRM/orders while GST/legal records are encrypted into{' '}
                    <code>data/dpdp-compliance-vault.ndjson</code> ({dpdpVaultCount} entries). Download anytime to Google Drive / USB.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportDpdpVault}
                    className="rounded-xl border border-[#0D5C46] bg-[#EFF7F3] px-3 py-1.5 font-extrabold text-[#0D5C46] hover:bg-[#DCFCE7]"
                  >
                    Download Encrypted Vault (.json)
                  </button>
                  <button
                    type="button"
                    onClick={handleDecryptDpdpVault}
                    className="rounded-xl border border-[#DCE7E1] bg-[#FAFDFB] px-3 py-1.5 font-bold text-[#355246]"
                  >
                    Inspect Vault ({dpdpVaultCount})
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-[#355246]">
                  Optional Free Off-Mac Archive Webhook (e.g. Google Apps Script → Private Google Drive)
                </label>
                <input
                  type="url"
                  value={adminSettings.dpdp_webhook_url || ''}
                  onChange={(e) =>
                    setAdminSettings({ ...adminSettings, dpdp_webhook_url: e.target.value })
                  }
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-xs"
                />
              </div>

              {dpdpRequests.length > 0 && (
                <div className="space-y-1.5 border-t border-[#EFF4F1] pt-2">
                  <p className="font-extrabold text-[#0B3B2E]">Recent DPDP Data Requests ({dpdpRequests.length})</p>
                  {dpdpRequests.slice(0, 6).map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAFDFB] px-2.5 py-1.5">
                      <span>
                        <strong>{r.request_type}</strong> • {r.phone || r.email} •{' '}
                        <span className="font-bold text-[#0D5C46]">{r.status}</span>
                      </span>
                      {r.request_type === 'ERASURE' && r.status !== 'ERASED_AND_ARCHIVED' && (
                        <button
                          type="button"
                          onClick={() => handleProcessDpdpErasure(r)}
                          className="rounded-lg bg-[#B91C1C] px-2.5 py-1 text-[10px] font-extrabold text-white"
                        >
                          Erase Live PII + Archive Vault
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {Array.isArray(decryptedVault) && (
                <pre className="max-h-48 overflow-auto rounded-lg bg-[#0B2B22] p-3 text-[10px] text-[#ECFDF5]">
                  {decryptedVault.length === 0
                    ? 'Vault is currently empty (no erasures archived yet).'
                    : JSON.stringify(decryptedVault, null, 2)}
                </pre>
              )}
            </div>
          </div>

          {/* Minimized Mini-Blog Editor (Admin Only) */}
          <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">
              Nursery Mini-Blog (Minimized on Storefront — Editable Only by Admin)
            </h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">Mini-Blog Title</label>
              <input
                type="text"
                value={adminSettings.mini_blog_title || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, mini_blog_title: e.target.value })
                }
                placeholder="e.g. Nursery Care Journal & Aquascaper Notes (Tap to Read)"
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs font-bold"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">
                Mini-Blog Story / Updates (Visitors tap to open anytime)
              </label>
              <textarea
                rows={4}
                value={adminSettings.mini_blog_content || ''}
                onChange={(e) =>
                  setAdminSettings({ ...adminSettings, mini_blog_content: e.target.value })
                }
                className="w-full rounded-xl border border-[#D4E2DA] bg-white px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B2E] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#0F513E]"
          >
            <Check className="h-4 w-4" />
            Save Settings
          </button>
        </form>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Product' : 'Add New Product'}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setFormOpen(false)} />
          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] pb-3">
              <h2 className="font-display text-xl font-bold text-[#0B3B2E]">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                onClick={() => setFormOpen(false)}
                aria-label="Close product modal"
                className="rounded-lg p-1.5 hover:bg-[#EFF5F1]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-[#355246]">Product Name *</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. White Bowl Lotus Tuber (Pre-Sprouted)"
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm focus:border-[#0D5C46] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-[#355246]">Category</label>
                  <select
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm"
                  >
                    <option value="">More Items (Uncategorized)</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                  <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#355246]">Selling Price (₹) *</label>
                    <input
                      required
                      type="number"
                      min="0"
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      placeholder="150"
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2.5 text-sm font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#355246]">
                      MRP (₹){previewOff > 0 ? ` • ${previewOff}% OFF` : ''}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.mrp}
                      onChange={(e) => setForm({ ...form, mrp: e.target.value })}
                      placeholder="250"
                      className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2.5 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Aquascaping Specs (Tropical Zone style) */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#355246]">Difficulty</label>
                  <select
                    value={form.difficulty}
                    onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#355246]">Light</label>
                  <select
                    value={form.light_level}
                    onChange={(e) => setForm({ ...form, light_level: e.target.value })}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#355246]">CO₂</label>
                  <select
                    value={form.co2_level}
                    onChange={(e) => setForm({ ...form, co2_level: e.target.value })}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="Low">Low / No CO₂</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-[#355246]">Placement</label>
                  <select
                    value={form.placement}
                    onChange={(e) => setForm({ ...form, placement: e.target.value })}
                    className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="Foreground">Foreground</option>
                    <option value="Midground">Midground</option>
                    <option value="Background">Background</option>
                    <option value="Floating">Floating</option>
                    <option value="Outdoor / Pond">Outdoor / Pond</option>
                  </select>
                </div>
              </div>

              {/* Product Photo & Video Upload + URL */}
              <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-3">
                <label className="block text-xs font-bold text-[#355246]">
                  Product Photos &amp; Videos (Optional — upload your real plant media)
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0D5C46] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#094736]">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading...' : 'Upload Photo or Video'}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>

                  <div className="flex flex-1 min-w-[200px] gap-1.5">
                    <input
                      type="text"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste photo / .mp4 video URL..."
                      className="flex-1 rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="rounded-xl border border-[#0D5C46] px-3 py-2 text-xs font-bold text-[#0D5C46]"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {(form.images.length > 0 || (form.videos && form.videos.length > 0)) && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {form.images.map((url, idx) => (
                      <div key={`img-${idx}`} className="relative h-16 w-16 overflow-hidden rounded-xl border border-[#D4E2DA]">
                        <img src={url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove photo"
                          className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                    {(form.videos || []).map((url, idx) => (
                      <div key={`vid-${idx}`} className="relative h-16 w-20 overflow-hidden rounded-xl border border-[#0D5C46]">
                        <video src={url} muted className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              videos: (prev.videos || []).filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove video"
                          className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* "How This Looks in a Tank" Carousel Media */}
              <div className="rounded-2xl border border-[#DCE7E1] bg-[#FAFDFB] p-4 space-y-3">
                <label className="block text-xs font-bold text-[#355246]">
                  &ldquo;How This Looks in a Tank&rdquo; Carousel (Photos &amp; Videos shown in minimizable showcase)
                </label>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    value={tankLookCaption}
                    onChange={(e) => setTankLookCaption(e.target.value)}
                    placeholder="Optional caption (e.g. 2ft low-tech tank @ week 4)"
                    className="rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                  />
                  <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0D5C46] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#094736]">
                    <Upload className="h-4 w-4" />
                    {uploading ? 'Uploading...' : 'Upload Tank Look Photo/Video'}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleTankLookUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={tankLookUrlInput}
                    onChange={(e) => setTankLookUrlInput(e.target.value)}
                    placeholder="Or paste photo / .mp4 video URL for tank carousel..."
                    className="flex-1 rounded-xl border border-[#D4E2DA] bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddTankLookUrl}
                    className="rounded-xl border border-[#0D5C46] px-3 py-2 text-xs font-bold text-[#0D5C46]"
                  >
                    Add Slide
                  </button>
                </div>
                {(form.tank_looks || []).length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(form.tank_looks || []).map((slide, idx) => (
                      <div key={`tl-${idx}`} className="relative h-16 w-20 overflow-hidden rounded-xl border border-[#0D5C46]">
                        {slide.type === 'video' ? (
                          <video src={slide.url} muted className="h-full w-full object-cover" />
                        ) : (
                          <img src={slide.url} alt="" className="h-full w-full object-cover" />
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              tank_looks: (prev.tank_looks || []).filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove tank look slide"
                          className="absolute right-0.5 top-0.5 rounded-full bg-black/70 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe plant appearance, size/stems included, tank placement..."
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Care Notes (Light / CO2 / Soil)</label>
                <input
                  type="text"
                  value={form.care_notes}
                  onChange={(e) => setForm({ ...form, care_notes: e.target.value })}
                  placeholder="e.g. Medium light • No CO2 required • Shrimp safe"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">
                  Minimized Product Summary Blog (Admin-Only Editable — collapsed before Reviews on Product Page)
                </label>
                <textarea
                  rows={4}
                  value={form.blog_article}
                  onChange={(e) => setForm({ ...form, blog_article: e.target.value })}
                  placeholder="Write detailed habitat background, planting steps, light/fertilizer schedule & aquascape tips..."
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">
                  Custom Offer / Festival Tag (Optional)
                </label>
                <input
                  type="text"
                  value={form.offer_badge}
                  onChange={(e) => setForm({ ...form, offer_badge: e.target.value })}
                  placeholder="e.g. Diwali Special / Combo Deal"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-bold text-[#11221B]">
                  <input
                    type="checkbox"
                    checked={form.in_stock}
                    onChange={(e) => setForm({ ...form, in_stock: e.target.checked })}
                    className="accent-[#0D5C46]"
                  />
                  In Stock (Available to buy)
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-[#B45309]">
                  <input
                    type="checkbox"
                    checked={form.is_best_seller}
                    onChange={(e) => setForm({ ...form, is_best_seller: e.target.checked })}
                    className="accent-[#D97706]"
                  />
                  Push to Best Sellers (★)
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-sky-900">
                  <input
                    type="checkbox"
                    checked={form.is_frozen}
                    onChange={(e) => setForm({ ...form, is_frozen: e.target.checked })}
                    className="accent-sky-700"
                  />
                  Freeze / Pause Long-Term
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-[#11221B]">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-[#0D5C46]"
                  />
                  Featured Item
                </label>
              </div>

              {form.is_frozen && (
                <div>
                  <label className="mb-1 block text-xs font-bold text-sky-900">
                    Freeze / Pause Message Shown on Product Card
                  </label>
                  <input
                    type="text"
                    value={form.freeze_reason}
                    onChange={(e) => setForm({ ...form, freeze_reason: e.target.value })}
                    placeholder="e.g. Orders Paused — Propagating until next month"
                    className="w-full rounded-xl border border-sky-200 bg-sky-50/50 px-3.5 py-2 text-sm text-sky-950"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E5ECE8]">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-xl border border-[#DCE7E1] px-4 py-2.5 text-xs font-bold text-[#4A6559]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#0B3B2E] px-6 py-2.5 text-xs font-extrabold text-white hover:bg-[#0F513E]"
                >
                  {editingId ? 'Save Changes' : 'Publish Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
