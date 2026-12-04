import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  RotateCcw,
  CheckCircle2,
  Clock,
  Truck,
  PackageCheck,
  ShieldAlert,
  Split,
  RefreshCw,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductMedia from '../components/ProductMedia';
import {
  buildCustomerOrderWhatsAppText,
  buildWhatsAppLink,
  buildWhatsAppReceiptText,
  formatINR,
  formatINRDecimal,
} from '../utils/whatsapp';

const ORDER_STEPS = [
  { key: 'PLACED', label: 'Placed', icon: Clock },
  { key: 'PROCESSING', label: 'Processing', icon: PackageCheck },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: CheckCircle2 },
];

function computeSplitChunks(total, maxChunk) {
  const t = Math.round(Number(total || 0));
  const cap = Math.max(500, Math.round(Number(maxChunk || 1999)));
  if (t <= cap) return [t];
  const parts = [];
  let rem = t;
  while (rem > 0) {
    const chunk = Math.min(cap, rem);
    parts.push(chunk);
    rem -= chunk;
  }
  return parts;
}

export default function OrderStatusPage() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const isFresh = searchParams.get('fresh') === '1';
  const navigate = useNavigate();
  const { settings, replaceCartFromOrder, showToast } = useStore();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [utr, setUtr] = useState('');
  const [submittingUtr, setSubmittingUtr] = useState(false);
  const [copiedReceipt, setCopiedReceipt] = useState(false);

  // Split pay state
  const [payMode, setPayMode] = useState('FULL'); // FULL | SPLIT
  const [activePartIdx, setActivePartIdx] = useState(0);

  const loadOrder = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(code)}`);
      if (!res.ok) {
        setOrder(null);
      } else {
        const data = await res.json();
        setOrder(data);
        setUtr(data.utr_number || '');
      }
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [code]);

  const splitThreshold = Number(settings.upi_split_threshold || 2000);
  const splitMaxChunk = Number(settings.upi_split_part_max || 1999);
  const isAboveSplitThreshold = order ? Number(order.grand_total) > splitThreshold : false;

  useEffect(() => {
    if (order && Number(order.grand_total) > splitThreshold) {
      setPayMode('SPLIT');
    } else {
      setPayMode('FULL');
    }
    setActivePartIdx(0);
  }, [order?.id, splitThreshold]);

  const splitAmounts = useMemo(() => {
    if (!order) return [];
    if (payMode !== 'SPLIT') return [Number(order.grand_total)];
    return computeSplitChunks(order.grand_total, splitMaxChunk);
  }, [order, payMode, splitMaxChunk]);

  const activePayAmount = splitAmounts[activePartIdx] || (order ? Number(order.grand_total) : 0);

  const upiUri = useMemo(() => {
    if (!order) return '';
    const pa = settings.upi_id || 'lotusaquascapers@upi';
    const pn = settings.upi_name || settings.store_name || 'The Lotus Aquascapers Aquarium';
    const am = Number(activePayAmount).toFixed(2);
    const tn =
      payMode === 'SPLIT'
        ? `Order ${order.order_number} Part ${activePartIdx + 1}`
        : `Order ${order.order_number}`;
    return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${am}&tn=${encodeURIComponent(
      tn
    )}&cu=INR`;
  }, [order, settings, activePayAmount, payMode, activePartIdx]);

  useEffect(() => {
    if (!upiUri) return;
    QRCode.toDataURL(upiUri, {
      width: 280,
      margin: 2,
      color: { dark: '#0B3B2E', light: '#FFFFFF' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [upiUri]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 space-y-4">
        <div className="h-28 animate-pulse rounded-3xl bg-[#E5EEE9]" />
        <div className="h-64 animate-pulse rounded-3xl bg-[#E5EEE9]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h2 className="font-display text-2xl font-bold text-[#0B3B2E]">Order Not Found</h2>
        <p className="mt-2 text-sm text-[#587266]">Check your order link or search by mobile number.</p>
        <Link to="/orders" className="mt-5 inline-block rounded-xl bg-[#0B3B2E] px-5 py-2.5 text-sm font-bold text-white">
          Track Orders
        </Link>
      </div>
    );
  }

  const requireHumanWa = String(settings.require_human_wa_before_qr || 'true') === 'true';
  const qrUnlocked = !requireHumanWa || Boolean(order.wa_verified) || order.payment_status === 'PAID';

  const storeWhatsApp = settings.whatsapp_number || '919619001470';
  const receiptText = buildWhatsAppReceiptText(order, settings, window.location.origin);
  const customerToStoreText = buildCustomerOrderWhatsAppText(order, settings, window.location.origin);
  const sendOrderWaLink = buildWhatsAppLink(storeWhatsApp, customerToStoreText);
  const askStatusWaLink = buildWhatsAppLink(
    storeWhatsApp,
    `Hi, is my order #${order.order_number} ready? (${window.location.href})`
  );

  const handleCopyUpi = async () => {
    await navigator.clipboard.writeText(settings.upi_id || 'lotusaquascapers@upi');
    showToast('UPI ID copied!');
  };

  const handleCopyReceipt = async () => {
    await navigator.clipboard.writeText(receiptText);
    setCopiedReceipt(true);
    showToast('WhatsApp receipt copied!');
    setTimeout(() => setCopiedReceipt(false), 2000);
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    if (!utr.trim() || utr.trim().length < 4) {
      showToast('Enter a valid UTR / UPI reference ID', 'error');
      return;
    }
    setSubmittingUtr(true);
    try {
      const payload =
        payMode === 'SPLIT'
          ? { utr_number: utr.trim(), partIndex: activePartIdx + 1, amount: activePayAmount }
          : { utr_number: utr.trim() };

      const res = await fetch(`/api/orders/${encodeURIComponent(order.short_code)}/submit-utr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Could not save UTR', 'error');
      } else {
        setOrder(data);
        if (payMode === 'SPLIT' && activePartIdx + 1 < splitAmounts.length) {
          setActivePartIdx((i) => i + 1);
          setUtr('');
          showToast(`Part ${activePartIdx + 1} UTR saved! Now pay Part ${activePartIdx + 2}.`);
        } else {
          showToast('UTR submitted! Store will verify and pack your plants.');
        }
      }
    } finally {
      setSubmittingUtr(false);
    }
  };

  const handleOrderAgain = () => {
    replaceCartFromOrder(order.items);
    navigate('/cart');
  };

  const stepIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.key === order.order_status)
  );

  const submittedSplits = order.split_payments || [];

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-20 sm:px-6 space-y-5">
      {/* Header matching Rudraksha /order-status */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="Back to Store"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] bg-white text-[#11221B] hover:bg-[#EFF5F1]"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#5A7569]">
              Your Order ID: #{order.order_number}
            </p>
            <h1 className="font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">
              Thank you for your Order ♥
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`tel:${settings.phone_number || '9619001470'}`}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] bg-white text-[#0B3B2E] hover:bg-[#EFF5F1]"
            aria-label="Call Store"
            title="Call Store"
          >
            <Phone className="h-4 w-4" />
          </a>
          <a
            href={askStatusWaLink}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#15803D] px-3.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#166534]"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">WhatsApp Us</span>
          </a>
        </div>
      </div>

      {/* Fresh Checkout Callout */}
      {isFresh && (
        <div className="rounded-2xl border border-[#86EFAC] bg-[#ECFDF5] p-4 shadow-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-extrabold text-[#065F46]">
                {qrUnlocked
                  ? 'Step 2: Send this order on WhatsApp & complete UPI payment'
                  : 'Step 1: Send your order on WhatsApp to confirm live stock & unlock UPI QR'}
              </p>
              <p className="text-xs text-[#047857]">
                Tap below to message our WhatsApp desk with your order details.
              </p>
            </div>
            <a
              href={sendOrderWaLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#15803D]"
            >
              <MessageCircle className="h-4 w-4" />
              Send Order on WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* Order Progress & Status Badges */}
      <div className="rounded-3xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E6F2EC] px-3 py-1 text-xs font-extrabold text-[#0D5C46]">
              Status: {order.order_status}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                order.payment_status === 'PAID'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : order.payment_status === 'VERIFICATION_PENDING'
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-[#FEE2E2] text-[#B91C1C]'
              }`}
            >
              Payment: {order.payment_status.replace('_', ' ')}
            </span>
          </div>
          <span className="text-xs font-medium text-[#5A7569]">
            Link Code: <code className="font-bold text-[#0B3B2E]">{order.short_code}</code>
          </span>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {ORDER_STEPS.map((st, idx) => {
            const Icon = st.icon;
            const active = idx <= stepIndex && order.order_status !== 'CANCELLED';
            return (
              <div key={st.key} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full ${
                    active ? 'bg-[#0D5C46] text-white' : 'bg-[#EFF5F1] text-[#879E93]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <span className={`mt-1.5 text-[11px] font-bold ${active ? 'text-[#0B3B2E]' : 'text-[#879E93]'}`}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* WHATSAPP HUMAN VERIFICATION GATE OR DIRECT UPI QR (+ SPLIT PAY) */}
      {order.payment_status !== 'PAID' && order.payment_method !== 'COD' && (
        !qrUnlocked ? (
          <div className="rounded-3xl border border-[#FDE68A] bg-[#FFFBEB] p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#B45309]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#B45309]">
                  Human WhatsApp Verification Required Before Payment
                </p>
                <h2 className="font-display mt-0.5 text-xl font-bold text-[#11221B]">
                  Confirm on WhatsApp to Unlock UPI QR Code
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#78350F]">
                  To protect buyers and ensure your WhatsApp number belongs to a real customer (and confirm live aquatic
                  plant stock), we share the UPI payment QR after you message us on WhatsApp.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={sendOrderWaLink}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-3 text-xs font-extrabold text-white shadow-sm hover:bg-[#15803D]"
              >
                <MessageCircle className="h-4 w-4" />
                1. Send Order &amp; Verify on WhatsApp
              </a>

              <button
                type="button"
                onClick={loadOrder}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D97706] bg-white px-4 py-3 text-xs font-extrabold text-[#B45309] hover:bg-[#FEF3C7]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                2. Refresh After Store Unlocks QR
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl border border-[#CBE0D5] bg-gradient-to-br from-white to-[#F2F8F5] p-6 shadow-sm space-y-5">
            {/* Advisory Notice for > ₹2,000 + Split Pay Switch */}
            {isAboveSplitThreshold && (
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[220px]">
                    <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#B45309]">
                      <Split className="h-4 w-4" />
                      UPI Split Pay Available (Order Above {formatINR(splitThreshold)})
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#78350F]">
                      Some banks, PPI wallets, or UPI apps limit single transactions above ₹{splitThreshold.toLocaleString('en-IN')}{' '}
                      (and wallet merchant transactions &gt;₹2,000 carry NPCI PPI interchange rules). You can split this
                      payment into smaller UPI parts below. <em>(Note: Full order total applies for GST/accounting.)</em>
                    </p>
                  </div>

                  <div className="flex rounded-xl border border-[#FCD34D] bg-white p-1 text-xs font-extrabold">
                    <button
                      type="button"
                      onClick={() => {
                        setPayMode('SPLIT');
                        setActivePartIdx(0);
                      }}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        payMode === 'SPLIT' ? 'bg-[#D97706] text-white' : 'text-[#92400E]'
                      }`}
                    >
                      Split Pay ({computeSplitChunks(order.grand_total, splitMaxChunk).length} Parts)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPayMode('FULL');
                        setActivePartIdx(0);
                      }}
                      className={`rounded-lg px-3 py-1.5 transition ${
                        payMode === 'FULL' ? 'bg-[#0B3B2E] text-white' : 'text-[#355246]'
                      }`}
                    >
                      Pay Full
                    </button>
                  </div>
                </div>

                {payMode === 'SPLIT' && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {splitAmounts.map((amt, idx) => {
                      const done = submittedSplits.find((s) => Number(s.part) === idx + 1);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePartIdx(idx)}
                          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                            activePartIdx === idx
                              ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                              : done
                              ? 'border-[#86EFAC] bg-[#DCFCE7] text-[#15803D]'
                              : 'border-[#E5D5B5] bg-white text-[#11221B]'
                          }`}
                        >
                          <span>
                            Part {idx + 1}: {formatINR(amt)}
                          </span>
                          {done && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex flex-col items-center rounded-2xl border border-[#DCE7E1] bg-white p-3.5 shadow-xs shrink-0">
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="UPI Payment QR" className="h-44 w-44" />
                ) : (
                  <div className="flex h-44 w-44 items-center justify-center text-[#879E93]">
                    <QrCode className="h-12 w-12" />
                  </div>
                )}
                <span className="mt-1 text-[11px] font-extrabold text-[#0B3B2E]">
                  Scan with GPay / PhonePe / Paytm
                </span>
              </div>

              <div className="flex-1 space-y-3.5">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D5C46]">
                    Pay Online • Verified Order QR
                    {payMode === 'SPLIT' ? ` • Part ${activePartIdx + 1} of ${splitAmounts.length}` : ''}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0B3B2E]">
                    Pay Now: {formatINR(activePayAmount)}
                  </h2>
                  {payMode === 'SPLIT' && (
                    <p className="text-xs font-semibold text-[#587266]">
                      Order Total: {formatINR(order.grand_total)}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#4F6B5E]">
                    Pay directly to <strong>{settings.upi_name || 'Moonstar Aqua'}</strong> via any
                    UPI app.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={upiUri}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B2E] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#0F513E]"
                  >
                    Pay {formatINR(activePayAmount)} via UPI App
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBE0D5] bg-white px-3.5 py-2.5 text-xs font-bold text-[#0B3B2E] hover:bg-[#EFF7F3]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {settings.upi_id || 'lotusaquascapers@upi'}
                  </button>
                </div>

                <form onSubmit={handleSubmitUtr} className="pt-2 border-t border-[#DDECE4] space-y-2">
                  <label className="block text-xs font-bold text-[#355246]">
                    {payMode === 'SPLIT'
                      ? `Enter Part ${activePartIdx + 1} (${formatINR(activePayAmount)}) UPI / UTR Reference:`
                      : 'Already Paid? Enter 12-digit UPI / UTR Reference Number:'}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={utr}
                      onChange={(e) => setUtr(e.target.value)}
                      placeholder="e.g. 432910582910"
                      className="flex-1 rounded-xl border border-[#CBE0D5] bg-white px-3 py-2 text-xs font-semibold text-[#11221B] focus:border-[#0D5C46] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingUtr}
                      className="rounded-xl bg-[#D97706] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#B45309]"
                    >
                      {submittingUtr ? 'Saving...' : 'Submit UTR'}
                    </button>
                  </div>
                </form>

                {submittedSplits.length > 0 && (
                  <div className="rounded-xl bg-white/80 p-2.5 text-[11px] text-[#065F46] border border-[#BBF7D0]">
                    <p className="font-extrabold">Submitted Split UTRs:</p>
                    {submittedSplits.map((s) => (
                      <p key={s.part}>
                        • Part {s.part} ({formatINR(s.amount)}): <code>{s.utr}</code>
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      )}

      {/* Itemized Order Details */}
      <div className="rounded-3xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Your Order Details</h2>
          <button
            onClick={handleOrderAgain}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D5C46] bg-[#EFF7F3] px-3 py-1.5 text-xs font-extrabold text-[#0D5C46] hover:bg-[#0D5C46] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Order Again
          </button>
        </div>

        <div className="divide-y divide-[#EFF4F1]">
          {(order.items || []).map((item, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EFF5F1]">
                  <ProductMedia images={item.image ? [item.image] : []} alt={item.name} compact />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#11221B]">
                    {item.qty} × {item.name}
                  </p>
                  <p className="text-xs text-[#5A7569]">{formatINRDecimal(item.price)} each</p>
                </div>
              </div>
              <span className="text-sm font-extrabold text-[#0B3B2E]">
                {formatINRDecimal(Number(item.price) * Number(item.qty))}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border-t border-[#EFF4F1] pt-3 text-sm">
          <div className="flex justify-between text-[#587266]">
            <span>Item Total</span>
            <span>{formatINRDecimal(order.item_total)}</span>
          </div>
          <div className="flex justify-between text-[#587266]">
            <span>Delivery Charge</span>
            <span>
              {Number(order.delivery_charge) > 0 ? formatINRDecimal(order.delivery_charge) : 'FREE'}
            </span>
          </div>
          {Number(order.gift_wrap_fee) > 0 && (
            <div className="flex justify-between text-[#587266]">
              <span>🎁 Gift Pack &amp; Note</span>
              <span>{formatINRDecimal(order.gift_wrap_fee)}</span>
            </div>
          )}
          {order.free_gift_included && (
            <div className="flex justify-between rounded-xl bg-[#ECFDF5] px-3 py-1.5 text-xs font-extrabold text-[#15803D]">
              <span>🎁 Unlocked Free Bonus</span>
              <span>{order.free_gift_included} (FREE)</span>
            </div>
          )}
          <div className="flex justify-between pt-1.5 text-base font-extrabold text-[#0B3B2E]">
            <span>Total Order Amount</span>
            <span>{formatINR(order.grand_total)} /-</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F6F9F7] p-3.5 text-xs text-[#3D594D] space-y-1">
          <p className="font-bold text-[#11221B]">
            Delivering to: {order.customer_name} ({order.customer_phone})
          </p>
          <p>{[order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(', ')}</p>
          {order.instructions && <p className="italic">Note: {order.instructions}</p>}
        </div>
      </div>

      {/* Exact WhatsApp Receipt Preview & Send Button */}
      <div className="rounded-3xl border border-[#DCE7E1] bg-white p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">WhatsApp Receipt &amp; Shareable Order Link</h3>
            <p className="text-xs text-[#5A7569]">Exact formatted WhatsApp receipt with your live Pay Online link</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyReceipt}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] bg-[#F6F9F7] px-3 py-2 text-xs font-bold text-[#11221B] hover:bg-[#EAF3EE]"
            >
              {copiedReceipt ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedReceipt ? 'Copied' : 'Copy Receipt'}
            </button>
            <a
              href={sendOrderWaLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Send to WhatsApp
            </a>
          </div>
        </div>

        <pre className="whitespace-pre-wrap rounded-2xl border border-[#E5ECE8] bg-[#F4FBF6] p-4 font-sans text-xs leading-relaxed text-[#143326]">
          {receiptText}
        </pre>
      </div>
    </div>
  );
}
