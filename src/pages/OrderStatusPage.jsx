import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  Copy,
  Check,
  RotateCcw,
  CheckCircle2,
  Clock,
  Truck,
  PackageCheck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import ProductMedia from '../components/ProductMedia';
import {
  buildCustomerOrderWhatsAppText,
  buildWhatsAppLink,
  formatINR,
  formatINRDecimal,
} from '../utils/whatsapp';

const ORDER_STEPS = [
  { key: 'PLACED', label: 'Placed', icon: Clock },
  { key: 'PROCESSING', label: 'Processing', icon: PackageCheck },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: CheckCircle2 },
];

export default function OrderStatusPage() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const isFresh = searchParams.get('fresh') === '1';
  const navigate = useNavigate();
  const { settings, replaceCartFromOrder, showToast } = useStore();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedBill, setCopiedBill] = useState(false);

  const loadOrder = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(code)}`);
      if (!res.ok) {
        setOrder(null);
      } else {
        const data = await res.json();
        setOrder(data);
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
        <Link to="/orders" className="neu-btn-primary mt-5 inline-block rounded-xl px-5 py-2.5 text-sm font-bold text-white">
          Track Orders
        </Link>
      </div>
    );
  }

  const storeWhatsApp = settings.whatsapp_number || '919619001470';
  const displayPhone = settings.phone_number || '9619001470';
  const customerToStoreText = buildCustomerOrderWhatsAppText(order, settings, window.location.origin);
  const sendOrderWaLink = buildWhatsAppLink(storeWhatsApp, customerToStoreText);
  const askStatusWaLink = buildWhatsAppLink(
    storeWhatsApp,
    `Hi, checking update on Order #${order.order_number} (${order.customer_name}, ${order.customer_phone}).`
  );

  const handleCopyBill = async () => {
    await navigator.clipboard.writeText(customerToStoreText);
    setCopiedBill(true);
    showToast('Full bill copied for WhatsApp!');
    setTimeout(() => setCopiedBill(false), 2000);
  };

  const handleOrderAgain = () => {
    replaceCartFromOrder(order.items);
    navigate('/cart');
  };

  const stepIndex = Math.max(
    0,
    ORDER_STEPS.findIndex((s) => s.key === order.order_status)
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-20 sm:px-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            aria-label="Back to Store"
            className="neu-btn flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] text-[#11221B]"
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
            href={`tel:${displayPhone}`}
            className="neu-btn flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE7E1] text-[#0B3B2E]"
            aria-label="Call Store"
            title="Call Store"
          >
            <Phone className="h-4 w-4" />
          </a>
          <a
            href={askStatusWaLink}
            target="_blank"
            rel="noreferrer"
            className="flex h-10 items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#15803D]"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">WhatsApp Us</span>
          </a>
        </div>
      </div>

      {/* Primary WhatsApp Bill DM Callout (Customer -> 9619001470) */}
      <div className="rounded-3xl glass-card border-2 border-[#22C55E] p-6 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="inline-block rounded-full bg-[#DCFCE7] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">
              {isFresh ? 'Final Step • Direct WhatsApp DM' : 'Order Bill Summary'}
            </span>
            <h2 className="font-display text-lg font-bold text-[#0B3B2E] sm:text-xl">
              Send Your Full Bill to {displayPhone} on WhatsApp
            </h2>
            <p className="text-xs leading-relaxed text-[#355246]">
              Tap below to DM your itemized bill, name, phone number &amp; delivery address from your WhatsApp to ours.
              We will verify live stock and share our personal UPI ID directly in chat to collect payment.
            </p>
          </div>
          <a
            href={sendOrderWaLink}
            target="_blank"
            rel="noreferrer"
            className="neu-btn-primary inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold text-white"
          >
            <MessageCircle className="h-4 w-4" />
            Send Bill to {displayPhone}
          </a>
        </div>
      </div>

      {/* Order Progress & Status Badges */}
      <div className="rounded-3xl glass-card p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#E6F2EC] px-3 py-1 text-xs font-extrabold text-[#0D5C46]">
              Status: {order.order_status}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                order.payment_status === 'PAID'
                  ? 'bg-[#DCFCE7] text-[#15803D]'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {order.payment_status === 'PAID' ? 'Payment Confirmed' : 'UPI Collected on WhatsApp'}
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

      {/* Itemized Order Details */}
      <div className="rounded-3xl glass-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#0B3B2E]">Your Order Details</h2>
          <button
            onClick={handleOrderAgain}
            className="neu-btn inline-flex items-center gap-1.5 rounded-xl border border-[#0D5C46] px-3 py-1.5 text-xs font-extrabold text-[#0D5C46]"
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
            <span>Delivery ({order.shipping_method === 'MUMBAI_PORTER' ? 'Mumbai Porter' : 'PAN-India Air'})</span>
            <span>
              {order.shipping_method === 'MUMBAI_PORTER'
                ? 'At actuals'
                : Number(order.delivery_charge) > 0
                ? formatINRDecimal(order.delivery_charge)
                : 'FREE'}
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
            <span>Total Bill Amount</span>
            <span>{formatINR(order.grand_total)} /-</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F6F9F7] p-3.5 text-xs text-[#3D594D] space-y-1">
          <p className="font-bold text-[#11221B]">
            Customer: {order.customer_name} ({order.customer_phone})
          </p>
          <p>{[order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(', ')}</p>
          {order.instructions && <p className="italic">Note: {order.instructions}</p>}
        </div>
      </div>

      {/* WhatsApp Bill DM Text Preview */}
      <div className="rounded-3xl glass-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#0B3B2E]">WhatsApp Bill Message ({displayPhone})</h3>
            <p className="text-xs text-[#5A7569]">Complete bill with your name, number &amp; delivery address</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyBill}
              className="neu-btn inline-flex items-center gap-1.5 rounded-xl border border-[#DCE7E1] px-3 py-2 text-xs font-bold text-[#11221B]"
            >
              {copiedBill ? <Check className="h-3.5 w-3.5 text-[#15803D]" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedBill ? 'Copied' : 'Copy Bill'}
            </button>
            <a
              href={sendOrderWaLink}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#15803D]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Send on WhatsApp
            </a>
          </div>
        </div>

        <pre className="whitespace-pre-wrap rounded-2xl border border-[#E5ECE8] bg-[#F4FBF6] p-4 font-sans text-xs leading-relaxed text-[#143326]">
          {customerToStoreText}
        </pre>
      </div>
    </div>
  );
}
