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
 * Customer-to-Store Direct WhatsApp Bill DM (sent from customer's WhatsApp to 9619001470)
 * Includes full customer name, mobile number, delivery address, delivery method, itemized bill & total.
 */
export function buildCustomerOrderWhatsAppText(order, settings, origin = window.location.origin) {
  const storeName = settings?.store_name || 'MoonStar Cart Aqua';
  const orderLink = buildOrderStatusUrl(order.short_code, origin);
  const itemLines = (order.items || []).map(
    (item) => `• ${item.qty} × ${item.name} — ${formatINRDecimal(Number(item.price) * Number(item.qty))}`
  );

  const deliveryLabel =
    order.shipping_method === 'MUMBAI_PORTER'
      ? 'Mumbai Same-Day (Porter — charges at actuals)'
      : Number(order.delivery_charge) > 0
      ? `PAN-India Express Air (${formatINRDecimal(order.delivery_charge)})`
      : 'PAN-India Express Air (FREE)';

  const addressParts = [order.address_line, order.city, order.state, order.pincode]
    .filter(Boolean)
    .join(', ');

  return [
    `Hello *${storeName}* 🪷`,
    `Here is my checked-out order bill. Please share your UPI ID to pay!`,
    '',
    `*ORDER BILL #${order.order_number}*`,
    '--------------------------------',
    ...itemLines,
    Number(order.email_discount_amount) > 0
      ? `• 🎟️ Verified Email Discount — -${formatINRDecimal(order.email_discount_amount)}`
      : '',
    Number(order.gift_wrap_fee) > 0
      ? `• 🎁 Gift Pack & Note — ${formatINRDecimal(order.gift_wrap_fee)}`
      : '',
    `• Delivery (${deliveryLabel})`,
    order.free_gift_included ? `• 🎁 Free Bonus: ${order.free_gift_included} (FREE)` : '',
    '--------------------------------',
    `*TOTAL BILL AMOUNT: ₹${Number(order.grand_total)} /-* 🧾`,
    '',
    '*Customer Details:*',
    `*Name:* ${order.customer_name}`,
    `*Phone:* ${order.customer_phone}`,
    order.customer_email ? `*Email:* ${order.customer_email}` : '',
    `*Address:* ${addressParts}`,
    order.instructions ? `*Instructions:* ${order.instructions}` : '',
    '',
    `Order Ref Link: ${orderLink}`,
  ]
    .filter((l) => l !== '')
    .join('\n');
}

/**
 * Store-to-Customer WhatsApp Receipt Format (payment collected manually by owner on WhatsApp)
 */
export function buildWhatsAppReceiptText(order, settings, origin = window.location.origin) {
  const storeName = settings?.store_name || 'MoonStar Cart Aqua';
  const orderLink = buildOrderStatusUrl(order.short_code, origin);
  const lines = (order.items || []).map(
    (item, idx) =>
      `${idx === 0 ? '' : ' '}${item.qty} x ${item.name} (${formatINRDecimal(Number(item.price) * Number(item.qty))})`
  );

  if (order.shipping_method === 'MUMBAI_PORTER') {
    lines.push(' Delivery (Mumbai Same-Day Porter at actuals)');
  } else if (Number(order.delivery_charge) > 0) {
    lines.push(` Delivery Charge (${formatINRDecimal(order.delivery_charge)})`);
  } else {
    lines.push(' Delivery Charge (FREE)');
  }

  const addressParts = [order.address_line, order.city, order.state, order.pincode]
    .filter(Boolean)
    .join(', ');

  return [
    'Hi,',
    '',
    `Here is your bill for Order #${order.order_number} from ${storeName} 🛒`,
    '',
    `*Total Bill Amount: ₹${Number(order.grand_total)} /-* 🧾`,
    '',
    `Customer: ${order.customer_name} (${order.customer_phone})`,
    `Address: ${addressParts}`,
    '',
    'Your Order Details',
    '...................',
    ...lines,
    '...................',
    `View Order Summary: ${orderLink}`,
    '',
    `Please reply on WhatsApp (${settings?.phone_number || '9619001470'}) — we will share our UPI ID right here to confirm payment!`,
    '',
    'To browse store again 👇',
    origin,
  ].join('\n');
}

export function buildWhatsAppLink(phone, text) {
  const normalized = normalizePhoneForWhatsApp(phone);
  return `https://api.whatsapp.com/send?phone=${normalized}&text=${encodeURIComponent(text)}`;
}

/**
 * Generates a formatted full-catalog price list ready to forward to any WhatsApp customer or group
 */
export function buildFullCatalogWhatsAppText(categories, products, settings, origin = window.location.origin) {
  const storeName = settings?.store_name || 'MoonStar Cart Aqua';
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
