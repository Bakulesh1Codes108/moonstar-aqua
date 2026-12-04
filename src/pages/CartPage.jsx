import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Trash2,
  Plus,
  Minus,
  ChevronDown,
  MapPin,
  FileText,
  ShieldCheck,
  BadgeCheck,
  MessageCircle,
  QrCode,
  ArrowRight,
  ShoppingBag,
  CheckCircle2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import OtpVerifyModal from '../components/OtpVerifyModal';
import ProductMedia from '../components/ProductMedia';
import { buildWhatsAppLink, discountPercent, formatINR } from '../utils/whatsapp';

const ADDRESS_KEY = 'lotus_aquascapers_saved_address_v1';
const VERIFIED_PHONE_KEY = 'lotus_verified_phone_v1';

export default function CartPage() {
  const {
    settings,
    products,
    cart,
    itemTotal,
    deliveryCharge,
    grandTotal,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    rememberOrderCode,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [summaryOpen, setSummaryOpen] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [address, setAddress] = useState(() => {
    try {
      const saved = localStorage.getItem(ADDRESS_KEY);
      return saved
        ? JSON.parse(saved)
        : {
            customer_name: '',
            customer_phone: '',
            address_line: '',
            city: '',
            state: '',
            pincode: '',
          };
    } catch {
      return {
        customer_name: '',
        customer_phone: '',
        address_line: '',
        city: '',
        state: '',
        pincode: '',
      };
    }
  });

  const [instructions, setInstructions] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI_WHATSAPP');
  const [shippingMethod, setShippingMethod] = useState('PAN_INDIA_AIR');
  const [giftWrap, setGiftWrap] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [pendingSubmitAfterOtp, setPendingSubmitAfterOtp] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState(() => localStorage.getItem(VERIFIED_PHONE_KEY) || '');

  const otpRequired = String(settings.otp_required_checkout || 'true') === 'true';
  const freeAbove = Number(settings.free_delivery_above || 999);
  const freeGiftMin = Number(settings.free_gift_threshold || 600);
  const freeGiftName = settings.free_gift_name || 'Free Live Aquatic Plant Cutting';
  const vipBonusMin = Number(settings.vip_bonus_threshold || 1500);
  const vipBonusName = settings.vip_bonus_name || 'Priority Insulated Packing + Bonus Floater';
  const giftWrapFee = Number(settings.gift_wrap_fee || 99);
  const effectiveDeliveryCharge = shippingMethod === 'MUMBAI_PORTER' ? 0 : deliveryCharge;
  const finalGrandTotal = itemTotal + effectiveDeliveryCharge + (giftWrap ? giftWrapFee : 0);

  const currentPhone10 = String(address.customer_phone || '').replace(/\D/g, '').slice(-10);
  const isPhoneVerified = Boolean(currentPhone10.length === 10 && verifiedPhone === currentPhone10);
  const totalSavings = cart.reduce((acc, i) => {
    const m = Number(i.mrp || 0);
    const p = Number(i.price || 0);
    return acc + (m > p ? (m - p) * i.qty : 0);
  }, 0);
  const helpWaHref = buildWhatsAppLink(
    settings.whatsapp_number || '919619001470',
    `Hi ${settings.store_name || 'MOONSTAR AQUA'}! I need help with my cart (${formatINR(finalGrandTotal)}) before placing my order.`
  );
  const crossSells = products
    .filter((p) => p.in_stock && !p.is_frozen && !cart.some((c) => c.productId === p.id))
    .slice(0, 3);

  const handleField = (field, value) => {
    setAddress((prev) => {
      const next = { ...prev, [field]: value };
      localStorage.setItem(ADDRESS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const submitOrderRequest = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...address,
          instructions,
          payment_method: paymentMethod,
          shipping_method: shippingMethod,
          gift_wrap: giftWrap,
          items: cart.map((i) => ({ productId: i.productId, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to place order', 'error');
        setSubmitting(false);
        return;
      }
      rememberOrderCode(data.short_code);
      clearCart();
      showToast(`Order #${data.order_number} placed!`);
      navigate(`/order-status/${data.short_code}?fresh=1`);
    } catch {
      showToast('Network error while placing order', 'error');
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    if (!address.customer_name.trim() || !address.customer_phone.trim() || !address.address_line.trim()) {
      showToast('Please fill your name, WhatsApp number, and delivery address', 'error');
      return;
    }

    if (otpRequired && !isPhoneVerified) {
      setPendingSubmitAfterOtp(true);
      setOtpModalOpen(true);
      return;
    }

    await submitOrderRequest();
  };

  const handlePhoneVerified = (verified10) => {
    localStorage.setItem(VERIFIED_PHONE_KEY, verified10);
    setVerifiedPhone(verified10);
    handleField('customer_phone', verified10);
    setOtpModalOpen(false);
    if (pendingSubmitAfterOtp) {
      setPendingSubmitAfterOtp(false);
      submitOrderRequest();
    }
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#E6F2EC] text-[#0D5C46]">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="font-display mt-5 text-2xl font-bold text-[#0B3B2E]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[#587266]">
          Explore our live aquatic plants, bowl lotus, and aquarium essentials to get started.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#0B3B2E] px-6 py-3 text-sm font-extrabold text-white shadow-md hover:bg-[#0F513E]"
        >
          Browse Plants <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-20 sm:px-6">
      <div className="mb-5 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] bg-white text-[#11221B] hover:bg-[#EFF5F1]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Cart &amp; Checkout</h1>
          <p className="text-xs font-medium text-[#5A7569]">
            Instant order confirmation • Direct UPI &amp; WhatsApp Receipt
          </p>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Items + Address + Instructions */}
        <div className="space-y-5 lg:col-span-7">
          {/* Collapsible Order Summary (Rudraksha style) */}
          <div className="overflow-hidden rounded-2xl border border-[#DCE7E1] bg-white shadow-xs">
            <button
              type="button"
              onClick={() => setSummaryOpen((v) => !v)}
              className="flex w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <h2 className="text-sm font-extrabold text-[#11221B]">
                  Order Summary ({cart.reduce((s, i) => s + i.qty, 0)} items)
                </h2>
                <p className="text-xs text-[#5A7569]">Item Total: {formatINR(itemTotal)}</p>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-[#587266] transition-transform ${summaryOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {summaryOpen && (
              <div className="divide-y divide-[#EFF4F1] border-t border-[#EFF4F1] px-5">
                {cart.map((item) => {
                  const off = discountPercent(item.price, item.mrp);
                  return (
                    <div key={item.productId} className="flex items-center justify-between gap-3 py-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#EFF5F1]">
                          <ProductMedia images={item.image ? [item.image] : []} alt={item.name} compact />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#11221B]">{item.name}</p>
                          <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5">
                            <span className="text-xs font-extrabold text-[#0B3B2E]">{formatINR(item.price)}</span>
                            {item.mrp && Number(item.mrp) > Number(item.price) && (
                              <span className="text-[11px] text-[#879E93] line-through">
                                {formatINR(item.mrp)}
                              </span>
                            )}
                            {off > 0 && <span className="text-[11px] font-bold text-[#15803D]">{off}% OFF</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="flex items-center rounded-xl border border-[#D4E2DA] bg-[#F7FAF8]">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, -1)}
                            aria-label={`Decrease quantity of ${item.name}`}
                            className="p-1.5 text-[#0D5C46] hover:bg-[#E6F2EC] rounded-l-xl"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-extrabold text-[#11221B]">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.productId, 1)}
                            aria-label={`Increase quantity of ${item.name}`}
                            className="p-1.5 text-[#0D5C46] hover:bg-[#E6F2EC] rounded-r-xl"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="w-16 text-right">
                          <p className="text-sm font-extrabold text-[#0B3B2E]">
                            {formatINR(Number(item.price) * item.qty)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          title="Remove item"
                          className="rounded-lg p-1.5 text-[#879E93] hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery Address */}
          <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#0D5C46]" />
              <h2 className="text-sm font-extrabold text-[#11221B]">Delivery Address</h2>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Full Name *</label>
                <input
                  required
                  type="text"
                  value={address.customer_name}
                  onChange={(e) => handleField('customer_name', e.target.value)}
                  placeholder="e.g. Arjun Nair"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="block text-xs font-bold text-[#355246]">WhatsApp / Mobile Number *</label>
                  {isPhoneVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-extrabold text-[#15803D]">
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setPendingSubmitAfterOtp(false);
                        setOtpModalOpen(true);
                      }}
                      className="text-[11px] font-extrabold text-[#0D5C46] underline hover:text-[#0B3B2E]"
                    >
                      Verify via OTP
                    </button>
                  )}
                </div>
                <input
                  required
                  type="tel"
                  value={address.customer_phone}
                  onChange={(e) => handleField('customer_phone', e.target.value)}
                  placeholder="10-digit WhatsApp number"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-[#355246]">House / Street / Landmark *</label>
              <textarea
                required
                rows={2}
                value={address.address_line}
                onChange={(e) => handleField('address_line', e.target.value)}
                placeholder="House no., building, street, locality"
                className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">City</label>
                <input
                  type="text"
                  value={address.city}
                  onChange={(e) => handleField('city', e.target.value)}
                  placeholder="City"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">State</label>
                <input
                  type="text"
                  value={address.state}
                  onChange={(e) => handleField('state', e.target.value)}
                  placeholder="State"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#355246]">Pincode</label>
                <input
                  type="text"
                  value={address.pincode}
                  onChange={(e) => handleField('pincode', e.target.value)}
                  placeholder="682001"
                  className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Order Instructions & Gift Wrap */}
          <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#0D5C46]" />
              <h2 className="text-sm font-extrabold text-[#11221B]">Order Instructions &amp; Gifting</h2>
            </div>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="e.g., Call before delivery, pack extra wet moss..."
              className="w-full rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3.5 py-2.5 text-sm text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
            />
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5ECE8] bg-[#FAFDFB] p-3 text-xs">
              <input
                type="checkbox"
                checked={giftWrap}
                onChange={(e) => setGiftWrap(e.target.checked)}
                className="mt-0.5 accent-[#0D5C46]"
              />
              <span className="text-[#2E4A3E]">
                <strong>🎁 Sending this as a gift?</strong> Add eco gift-pack + handwritten note (+{formatINR(giftWrapFee)})
                and hide prices inside the parcel.
              </span>
            </label>
          </div>

          {/* 1-Click Cross-Sells (inspired by anubias.in) */}
          {crossSells.length > 0 && (
            <div className="rounded-2xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-extrabold text-[#0B3B2E]">Often Added to Planted Tanks</h2>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {crossSells.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between rounded-xl border border-[#E5ECE8] bg-[#FAFDFB] p-3 text-xs"
                  >
                    <p className="font-bold text-[#11221B] line-clamp-2">{p.name}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-extrabold text-[#0B3B2E]">
                        {formatINR(p.effective_price ?? p.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(p, 1)}
                        className="rounded-lg border border-[#0D5C46] bg-[#EFF7F3] px-2.5 py-1 text-[11px] font-extrabold text-[#0D5C46] hover:bg-[#0D5C46] hover:text-white"
                      >
                        + Add
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Rewards Progress + Payment Options + Totals + Place Order */}
        <div className="space-y-5 lg:col-span-5">
          {/* 3-Tier Gamified Rewards Bar (inspired by anubias.in) */}
          <div className="rounded-2xl border border-[#CBE0D5] bg-gradient-to-br from-[#F2F8F5] to-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs font-extrabold text-[#0B3B2E]">
              <span>🎁 Unlock Free Gifts &amp; Shipping</span>
              <span>{formatINR(itemTotal)}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCE7E1]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0D5C46] to-[#16A34A] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((itemTotal / Math.max(1, vipBonusMin)) * 100))}%`,
                }}
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
              <div
                className={`rounded-lg p-1.5 text-center ${
                  itemTotal >= freeGiftMin ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-white text-[#5A7569]'
                }`}
              >
                {itemTotal >= freeGiftMin ? '✓ ' : `Add ${formatINR(freeGiftMin - itemTotal)} `}
                {freeGiftName}
              </div>
              <div
                className={`rounded-lg p-1.5 text-center ${
                  freeAbove > 0 && itemTotal >= freeAbove
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-white text-[#5A7569]'
                }`}
              >
                {freeAbove > 0 && itemTotal >= freeAbove
                  ? '✓ Free Shipping!'
                  : `Add ${formatINR(Math.max(0, freeAbove - itemTotal))} Free Ship`}
              </div>
              <div
                className={`rounded-lg p-1.5 text-center ${
                  itemTotal >= vipBonusMin ? 'bg-[#FEF3C7] text-[#B45309]' : 'bg-white text-[#5A7569]'
                }`}
              >
                {itemTotal >= vipBonusMin
                  ? `✓ ${vipBonusName}`
                  : `Add ${formatINR(vipBonusMin - itemTotal)} VIP Pack`}
              </div>
            </div>
          </div>

          <div className="rounded-2xl glass-card p-5 space-y-4 sticky top-24">
            <h2 className="text-sm font-extrabold text-[#11221B]">Delivery Speed &amp; Payment Flow</h2>

            {/* Tropical Zone-inspired Shipping Selector (PAN India Air vs Mumbai Porter) */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0D5C46]">
                1. Delivery Method
              </p>
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                  shippingMethod === 'PAN_INDIA_AIR'
                    ? 'border-[#0D5C46] bg-[#EFF7F3]'
                    : 'border-[#DCE7E1] bg-white/70'
                }`}
              >
                <input
                  type="radio"
                  name="shippingMethod"
                  checked={shippingMethod === 'PAN_INDIA_AIR'}
                  onChange={() => setShippingMethod('PAN_INDIA_AIR')}
                  className="mt-0.5 accent-[#0D5C46]"
                />
                <div className="flex-1">
                  <p className="font-extrabold text-[#0B3B2E]">
                    PAN-India Express Air ({deliveryCharge === 0 ? 'FREE' : formatINR(deliveryCharge)})
                  </p>
                  <p className="text-[11px] text-[#587266]">
                    Dispatched Mon/Tue/Wed/Thu/Sat (skips Sunday transit holds).
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs transition ${
                  shippingMethod === 'MUMBAI_PORTER'
                    ? 'border-[#0D5C46] bg-[#EFF7F3]'
                    : 'border-[#DCE7E1] bg-white/70'
                }`}
              >
                <input
                  type="radio"
                  name="shippingMethod"
                  checked={shippingMethod === 'MUMBAI_PORTER'}
                  onChange={() => setShippingMethod('MUMBAI_PORTER')}
                  className="mt-0.5 accent-[#0D5C46]"
                />
                <div className="flex-1">
                  <p className="font-extrabold text-[#0B3B2E]">Mumbai Same-Day Delivery (Porter)</p>
                  <p className="text-[11px] text-[#587266]">
                    Same-day delivery within Mumbai. Porter fee borne at actuals via WhatsApp.
                  </p>
                </div>
              </label>
            </div>

            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0D5C46] pt-1">
              2. Payment Method
            </p>

            <div className="space-y-2.5">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                  paymentMethod === 'UPI_WHATSAPP'
                    ? 'border-[#0D5C46] bg-[#EFF7F3]'
                    : 'border-[#DCE7E1] hover:bg-[#FAFDFB]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'UPI_WHATSAPP'}
                  onChange={() => setPaymentMethod('UPI_WHATSAPP')}
                  className="mt-1 accent-[#0D5C46]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B3B2E]">
                    <QrCode className="h-4 w-4 text-[#0D5C46]" />
                    Pay Online via UPI Link / QR + WhatsApp
                  </div>
                  <p className="mt-1 text-[11px] text-[#587266]">
                    Creates your order link immediately with scannable UPI QR, GPay/PhonePe button &amp; WhatsApp receipt.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                  paymentMethod === 'WHATSAPP_ONLY'
                    ? 'border-[#0D5C46] bg-[#EFF7F3]'
                    : 'border-[#DCE7E1] hover:bg-[#FAFDFB]'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'WHATSAPP_ONLY'}
                  onChange={() => setPaymentMethod('WHATSAPP_ONLY')}
                  className="mt-1 accent-[#0D5C46]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#0B3B2E]">
                    <MessageCircle className="h-4 w-4 text-[#15803D]" />
                    Send Order to WhatsApp &amp; Pay Later
                  </div>
                  <p className="mt-1 text-[11px] text-[#587266]">
                    Confirm plant availability with the nursery on WhatsApp and pay anytime via your order link.
                  </p>
                </div>
              </label>

              <div className="rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#355246]">
                <strong>Prepaid Only (No COD):</strong> Live aquatic plants rarely survive returned Cash-on-Delivery
                parcels. Verify via WhatsApp and pay smoothly via zero-fee UPI QR.
              </div>
            </div>

            <div className="space-y-2 border-t border-[#EFF4F1] pt-4 text-sm">
              {totalSavings > 0 && (
                <div className="flex items-center justify-between rounded-xl bg-[#ECFDF5] px-3 py-1.5 text-xs font-extrabold text-[#15803D]">
                  <span>Your Total Savings</span>
                  <span>Save {formatINR(totalSavings)} 🎉</span>
                </div>
              )}
              <div className="flex justify-between text-[#4A6559]">
                <span>Item Total</span>
                <span className="font-bold text-[#11221B]">{formatINR(itemTotal)}</span>
              </div>
              <div className="flex justify-between text-[#4A6559]">
                <span>Delivery Charge</span>
                {shippingMethod === 'MUMBAI_PORTER' ? (
                  <span className="font-extrabold text-[#0D5C46]">Porter (At actuals)</span>
                ) : effectiveDeliveryCharge === 0 ? (
                  <span className="font-extrabold text-[#15803D]">FREE</span>
                ) : (
                  <span className="font-bold text-[#11221B]">{formatINR(effectiveDeliveryCharge)}</span>
                )}
              </div>
              {freeAbove > 0 && effectiveDeliveryCharge > 0 && (
                <p className="rounded-lg bg-[#FFFBEB] px-2.5 py-1.5 text-[11px] font-semibold text-[#B45309]">
                  Add {formatINR(freeAbove - itemTotal)} more for FREE delivery!
                </p>
              )}
              {giftWrap && (
                <div className="flex justify-between text-[#4A6559]">
                  <span>Gift Pack &amp; Handwritten Note</span>
                  <span className="font-bold text-[#11221B]">{formatINR(giftWrapFee)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[#EFF4F1] pt-2.5 text-base font-extrabold text-[#0B3B2E]">
                <span>Grand Total</span>
                <span>{formatINR(finalGrandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B2E] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0F513E] disabled:opacity-60"
            >
              {submitting ? 'Placing Order...' : `Place Order • ${formatINR(finalGrandTotal)}`}
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex items-center justify-center gap-4 border-t border-[#EFF4F1] pt-3 text-[11px] font-semibold text-[#5A7569]">
              <span className="flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0D5C46]" /> Prepaid Live Guarantee
              </span>
              <span className="text-[#D4E2DA]">|</span>
              <a
                href={helpWaHref}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 font-bold text-[#15803D] hover:underline"
              >
                <MessageCircle className="h-3.5 w-3.5" /> Help on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </form>

      <OtpVerifyModal
        open={otpModalOpen}
        initialPhone={address.customer_phone}
        onClose={() => {
          setOtpModalOpen(false);
          setPendingSubmitAfterOtp(false);
        }}
        onVerified={handlePhoneVerified}
      />
    </div>
  );
}
