export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatINRDecimal(amount) {
  const num = Number(amount || 0);
  return `₹${num.toFixed(2)}/-`;
}

export function discountPercent(price, mrp) {
  const p = Number(price || 0);
  const m = Number(mrp || 0);
  if (!m || m <= p) return 0;
  return Math.round(((m - p) / m) * 100);
}

export function normalizePhoneForWhatsApp(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildOrderStatusUrl(shortCode, origin = window.location.origin) {
  return `${origin}/order-status/${shortCode}`;
}

/**
 * Exact Rudraksha Aquatics / Digital Showroom WhatsApp receipt format
 */
export function buildWhatsAppReceiptText(order, settings, origin = window.location.origin) {
  const storeName = settings?.store_name || 'MOONSTAR AQUA';
  const orderLink = buildOrderStatusUrl(order.short_code, origin);
  const lines = (order.items || []).map(
    (item, idx) => `${idx === 0 ? '' : ' '}${item.qty} x ${item.name} (${formatINRDecimal(Number(item.price) * Number(item.qty))})`
  );

  if (Number(order.delivery_charge) > 0) {
    lines.push(` Delivery Charge (${formatINRDecimal(order.delivery_charge)})`);
  } else {
    lines.push(' Delivery Charge (FREE)');
  }

  return [
    'Hi,',
    '',
    `Here is your receipt of order ${order.order_number} from ${storeName} 🛒`,
    '',
    `*Total Order Amount: ₹${Number(order.grand_total)} /-* 🧾`,
    '',
    'To *pay online*, click on the link below!',
    '',
    `*👉 ${orderLink} 👈*`,
    '',
    'Your Order Details',
    '...................',
    ...lines,
    '...................',
    'Your order is being processed and will be delivered soon.',
    '',
    'To order again, click here 👇',
    origin,
  ].join('\n');
}

/**
 * Customer-to-Store WhatsApp message when customer clicks "Send Order on WhatsApp"
 */
export function buildCustomerOrderWhatsAppText(order, settings, origin = window.location.origin) {
  const storeName = settings?.store_name || 'MOONSTAR AQUA';
  const orderLink = buildOrderStatusUrl(order.short_code, origin);
  const itemLines = (order.items || []).map(
    (item) => `• ${item.qty} x ${item.name} — ${formatINRDecimal(Number(item.price) * Number(item.qty))}`
  );

  const addressParts = [order.address_line, order.city, order.state, order.pincode].filter(Boolean).join(', ');

  return [
    `Hello *${storeName}* 🪷`,
    `I have placed a new order!`,
    '',
    `*Order #${order.order_number}*`,
    `*Total Amount: ₹${Number(order.grand_total)} /-*`,
    '',
    '*Items:*',
    ...itemLines,
    `Delivery Charge: ${Number(order.delivery_charge) > 0 ? formatINRDecimal(order.delivery_charge) : 'FREE'}`,
    '',
    `*Customer:* ${order.customer_name} (${order.customer_phone})`,
    `*Address:* ${addressParts}`,
    order.instructions ? `*Note:* ${order.instructions}` : '',
    order.utr_number ? `*UTR Paid:* ${order.utr_number}` : '',
    '',
    `Order & Pay Link: ${orderLink}`,
  ]
    .filter((l) => l !== '')
    .join('\n');
}

export function buildWhatsAppLink(phone, text) {
  const normalized = normalizePhoneForWhatsApp(phone);
  return `https://api.whatsapp.com/send?phone=${normalized}&text=${encodeURIComponent(text)}`;
}

/**
 * Generates a formatted full-catalog price list ready to forward to any WhatsApp customer or group
 */
export function buildFullCatalogWhatsAppText(categories, products, settings, origin = window.location.origin) {
  const storeName = settings?.store_name || 'MOONSTAR AQUA';
  const lines = [
    `🌙 *${storeName} — LIVE CATALOG & PRICE LIST*`,
    `Fresh nursery-grown aquatic plants & aquascaping supplies`,
    '',
  ];

  for (const cat of categories || []) {
    const items = (products || []).filter((p) => p.category_id === cat.id && p.in_stock && !p.is_frozen);
    if (items.length === 0) continue;
    lines.push(`${cat.emoji || '🌿'} *${cat.name}*`);
    for (const p of items) {
      const price = p.effective_price ?? p.price;
      const mrpPart = p.mrp && Number(p.mrp) > Number(price) ? ` ~(₹${p.mrp})~` : '';
      lines.push(`• ${p.name} — *₹${price}/-*${mrpPart}`);
    }
    lines.push('');
  }

  const uncategorized = (products || []).filter((p) => !p.category_id && p.in_stock && !p.is_frozen);
  if (uncategorized.length > 0) {
    lines.push('🌿 *More Items*');
    for (const p of uncategorized) {
      lines.push(`• ${p.name} — *₹${p.price}/-*`);
    }
    lines.push('');
  }

  lines.push(`🛒 *Order Online / View Photos:* ${origin}`);
  lines.push(`📄 *Printable Catalog:* ${origin}/catalog`);
  return lines.join('\n');
}
