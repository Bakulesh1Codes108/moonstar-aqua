import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Package, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../utils/whatsapp';

export default function OrdersPage() {
  const { myOrderCodes } = useStore();
  const [phoneQuery, setPhoneQuery] = useState('');
  const [orderCodeQuery, setOrderCodeQuery] = useState('');
  const [orders, setOrders] = useState([]);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!myOrderCodes.length) return;
    Promise.all(
      myOrderCodes.slice(0, 6).map((code) =>
        fetch(`/api/orders/${encodeURIComponent(code)}`).then((r) => (r.ok ? r.json() : null))
      )
    ).then((list) => setOrders(list.filter(Boolean)));
  }, [myOrderCodes]);

  const handlePhoneLookup = async (e) => {
    e.preventDefault();
    if (!phoneQuery.trim()) return;
    const res = await fetch(`/api/orders-by-phone/${encodeURIComponent(phoneQuery.trim())}`);
    if (res.ok) {
      const data = await res.json();
      setOrders(data);
      setSearched(true);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">My Orders &amp; Order Tracking</h1>
        <p className="mt-1 text-sm text-[#587266]">
          Look up your order status, pay via UPI, or view your WhatsApp receipt.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <form onSubmit={handlePhoneLookup} className="rounded-2xl border border-[#DCE7E1] bg-white p-4 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D5C46]">Find by Mobile Number</p>
          <div className="flex gap-2">
            <input
              type="tel"
              value={phoneQuery}
              onChange={(e) => setPhoneQuery(e.target.value)}
              placeholder="Enter mobile number..."
              className="flex-1 rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-sm focus:border-[#0D5C46] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0B3B2E] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F513E]"
            >
              Find
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-[#DCE7E1] bg-white p-4 space-y-3">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0D5C46]">Open by Order ID / Code</p>
          <div className="flex gap-2">
            <input
              type="text"
              value={orderCodeQuery}
              onChange={(e) => setOrderCodeQuery(e.target.value)}
              placeholder="e.g. tcupUItf or 14371973"
              className="flex-1 rounded-xl border border-[#D4E2DA] bg-[#FAFDFB] px-3 py-2 text-sm focus:border-[#0D5C46] focus:outline-none"
            />
            <Link
              to={orderCodeQuery.trim() ? `/order-status/${orderCodeQuery.trim()}` : '/order-status/tcupUItf'}
              className="inline-flex items-center rounded-xl bg-[#0D5C46] px-4 py-2 text-xs font-extrabold text-white"
            >
              Open
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-[#11221B]">
            {searched ? 'Matching Orders' : 'Recent Orders on This Device'}
          </h2>
          <Link to="/order-status/tcupUItf" className="text-xs font-bold text-[#0D5C46] hover:underline">
            View Sample Receipt (#14371973) →
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-[#DCE7E1] bg-white p-10 text-center">
            <Package className="mx-auto h-10 w-10 text-[#879E93]" />
            <p className="mt-2 text-sm font-bold text-[#11221B]">No orders found yet</p>
            <p className="mt-1 text-xs text-[#587266]">
              Place an order or enter your mobile number / order code above.
            </p>
          </div>
        ) : (
          orders.map((ord) => (
            <Link
              key={ord.id}
              to={`/order-status/${ord.short_code}`}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[#DCE7E1] bg-white p-4 shadow-xs transition hover:border-[#0D5C46]"
            >
              <div>
                <p className="text-sm font-extrabold text-[#0B3B2E]">
                  Order #{ord.order_number}{' '}
                  <span className="ml-2 rounded-full bg-[#E6F2EC] px-2.5 py-0.5 text-[11px] text-[#0D5C46]">
                    {ord.order_status}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#5A7569]">
                  {(ord.items || []).map((i) => `${i.qty}× ${i.name}`).join(', ')}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-base font-extrabold text-[#0B3B2E]">{formatINR(ord.grand_total)}</span>
                <ArrowRight className="h-4 w-4 text-[#0D5C46]" />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
