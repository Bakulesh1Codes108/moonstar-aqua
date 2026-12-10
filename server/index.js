import express from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, rootDir, uploadsDir } from './db.js';
import { ensureSeedData } from './seed.js';

ensureSeedData();

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// Lightweight in-memory sliding-window rate limiter against flood / brute-force attacks
const rateBuckets = new Map();
function createRateLimiter({ windowMs, max, message }) {
  return (req, res, next) => {
    const rawIp = String(req.headers['cf-connecting-ip'] || req.ip || 'unknown');
    const key = `${req.baseUrl || req.path}:${rawIp}`;
    const now = Date.now();
    let entry = rateBuckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
    }
    entry.count += 1;
    rateBuckets.set(key, entry);
    if (rateBuckets.size > 5000) {
      for (const [k, v] of rateBuckets.entries()) {
        if (now > v.resetAt) rateBuckets.delete(k);
      }
    }
    if (entry.count > max) {
      return res.status(429).json({ error: message || 'Too many requests. Please slow down.' });
    }
    next();
  };
}

const apiGeneralLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 240 });
const checkoutLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: 'Too many order attempts from this connection. Please wait a few minutes.',
});
const verificationLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 12,
  message: 'Too many verification code requests. Please wait a few minutes.',
});
const adminLoginLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many admin PIN attempts. Please wait 15 minutes.',
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));
app.use('/api', apiGeneralLimiter);
app.use('/uploads', express.static(uploadsDir));
app.use('/images', express.static(path.join(rootDir, 'public', 'images')));
app.use('/media', express.static(path.join(rootDir, 'public', 'media')));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 30 * 1024 * 1024 },
});

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function getSettingsObj() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  return obj;
}

function getPublicSettings() {
  const s = getSettingsObj();
  const {
    admin_pin,
    fast2sms_api_key,
    otp_webhook_url,
    telegram_bot_token,
    telegram_chat_id,
    brevo_api_key,
    resend_api_key,
    callmebot_apikey,
    ...safe
  } = s;
  return safe;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendTelegramMessage(htmlText, settings, opts = {}) {
  const { isCriticalAlert = false } = opts;
  const token = String(settings?.telegram_bot_token || '').trim();
  const chatId = String(settings?.telegram_chat_id || '').trim();
  if (!token || !chatId) {
    return { skipped: true, reason: 'Telegram bot token or chat ID not configured' };
  }
  if (String(settings?.telegram_down_only || 'false') === 'true' && !isCriticalAlert) {
    return { skipped: true, reason: 'Muted (telegram_down_only active)' };
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.description || 'Telegram API error' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function normalizeOtpPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return '';
  return digits.slice(-10);
}

function isLocalOwnerRequest(req) {
  const hasCfProxy = Boolean(
    req.headers['cf-connecting-ip'] ||
      req.headers['cf-ray'] ||
      req.headers['cf-visitor'] ||
      req.headers['x-forwarded-for']
  );
  const host = String(req.headers['host'] || '').toLowerCase();
  const remoteAddr = String(req.socket?.remoteAddress || req.ip || '').trim();
  const isLoopbackIp = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddr);
  const isLocalHost = host.startsWith('localhost:') || host === 'localhost' || host.startsWith('127.0.0.1:') || host === '127.0.0.1';
  return !hasCfProxy && isLocalHost && isLoopbackIp;
}

function checkAdminAuth(req, res, next) {
  if (!isLocalOwnerRequest(req)) {
    return res.status(403).json({ error: 'Owner Admin panel is only accessible on the store host computer (localhost).' });
  }
  const pin = req.headers['x-admin-pin'] || '';
  const currentPin = getSettingsObj().admin_pin || 'lotus123';
  if (pin !== currentPin) {
    return res.status(401).json({ error: 'Invalid admin PIN' });
  }
  next();
}

app.get('/api/admin/access-check', (req, res) => {
  const allowed = isLocalOwnerRequest(req);
  if (!allowed) {
    return res.status(403).json({ allowed: false });
  }
  res.json({ allowed: true });
});

function getIstParts() {
  const now = new Date();
  const istStr = now.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' });
  const istDate = new Date(istStr);
  const yyyy = istDate.getFullYear();
  const mm = String(istDate.getMonth() + 1).padStart(2, '0');
  const dd = String(istDate.getDate()).padStart(2, '0');
  const hh = String(istDate.getHours()).padStart(2, '0');
  const min = String(istDate.getMinutes()).padStart(2, '0');
  return {
    dateStr: `${yyyy}-${mm}-${dd}`,
    dayOfWeek: istDate.getDay(), // 0=Sun..6=Sat
    timeStr: `${hh}:${min}`,
  };
}

function isPromotionActiveNow(promo) {
  if (!promo || !promo.enabled) return false;
  const { dateStr, dayOfWeek, timeStr } = getIstParts();

  if (promo.start_date && dateStr < promo.start_date) return false;
  if (promo.end_date && dateStr > promo.end_date) return false;

  const allowedDays = String(promo.days_of_week || '0,1,2,3,4,5,6')
    .split(',')
    .map((d) => Number(d.trim()))
    .filter((n) => !Number.isNaN(n));
  if (allowedDays.length > 0 && !allowedDays.includes(dayOfWeek)) return false;

  const st = promo.start_time || '00:00';
  const et = promo.end_time || '23:59';
  if (st <= et) {
    if (timeStr < st || timeStr > et) return false;
  } else {
    // Overnight window (e.g. 22:00 to 04:00)
    if (timeStr < st && timeStr > et) return false;
  }
  return true;
}

function getActivePromotions() {
  const all = db.prepare('SELECT * FROM promotions ORDER BY id DESC').all();
  return all.filter(isPromotionActiveNow).map((p) => ({ ...p, enabled: Boolean(p.enabled), active_now: true }));
}

function getBestPromoForProduct(prod, activePromos) {
  let best = null;
  for (const promo of activePromos) {
    const matches =
      promo.target_type === 'ALL' ||
      (promo.target_type === 'BEST_SELLERS' && Boolean(prod.is_best_seller)) ||
      (promo.target_type === 'CATEGORY' && Number(promo.target_category_id) === Number(prod.category_id));
    if (matches) {
      if (!best || Number(promo.discount_percent) > Number(best.discount_percent)) {
        best = promo;
      }
    }
  }
  return best;
}

function hydrateProduct(row, activePromos = []) {
  if (!row) return null;
  const basePrice = Number(row.price);
  const bestPromo = getBestPromoForProduct(row, activePromos);
  const promoPct = bestPromo ? Number(bestPromo.discount_percent || 0) : 0;
  const effectivePrice =
    promoPct > 0 ? Math.max(1, Math.round(basePrice * (1 - promoPct / 100))) : basePrice;

  return {
    ...row,
    in_stock: Boolean(row.in_stock),
    featured: Boolean(row.featured),
    is_frozen: Boolean(row.is_frozen),
    is_best_seller: Boolean(row.is_best_seller),
    images: JSON.parse(row.images || '[]'),
    videos: JSON.parse(row.videos || '[]'),
    tank_looks: JSON.parse(row.tank_looks || '[]'),
    base_price: basePrice,
    effective_price: effectivePrice,
    active_promo: bestPromo
      ? { id: bestPromo.id, title: bestPromo.title, badge_text: bestPromo.badge_text, discount_percent: promoPct }
      : null,
  };
}

function hydrateOrder(row) {
  if (!row) return null;
  return {
    ...row,
    wa_verified: Boolean(row.wa_verified),
    items: JSON.parse(row.items || '[]'),
    split_payments: JSON.parse(row.split_payments || '[]'),
  };
}

function generateOrderNumber() {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

function generateShortCode(len = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

// --- PUBLIC STORE ROUTES ---

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/store', (_req, res) => {
  const settings = getPublicSettings();
  const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC').all();
  const activePromotions = getActivePromotions();
  const products = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.is_best_seller DESC, p.featured DESC, p.id DESC
    `)
    .all()
    .map((r) => hydrateProduct(r, activePromotions));

  res.json({ settings, categories, products, activePromotions });
});

app.get('/api/pincode/:pin', (req, res) => {
  const pin = String(req.params.pin || '').replace(/\D/g, '');
  if (pin.length !== 6) {
    return res.status(400).json({ error: 'Enter a valid 6-digit Indian PIN code.' });
  }
  const first = pin[0];
  const zoneMap = {
    '1': { region: 'Delhi NCR / Haryana / Punjab / North India', days: '3–5 business days' },
    '2': { region: 'Uttar Pradesh / Uttarakhand', days: '3–5 business days' },
    '3': { region: 'Rajasthan / Gujarat', days: '2–4 business days' },
    '4': { region: 'Mumbai / Maharashtra / Goa / MP', days: '1–3 business days' },
    '5': { region: 'Bengaluru / Karnataka / Telangana / AP', days: '2–4 business days' },
    '6': { region: 'Chennai / Tamil Nadu / Kerala', days: '2–4 business days' },
    '7': { region: 'Kolkata / West Bengal / Odisha / East India', days: '3–5 business days' },
    '8': { region: 'Bihar / Jharkhand', days: '4–6 business days' },
    '9': { region: 'Army Postal / Special Zones', days: '5–7 business days' },
  };
  const info = zoneMap[first] || { region: 'India', days: '3–6 business days' };
  res.json({ ok: true, pincode: pin, ...info });
});

app.get('/api/products', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;

  let sql = `
    SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (categoryId) {
    sql += ' AND p.category_id = ?';
    params.push(categoryId);
  }
  if (q) {
    sql += ' AND (LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY p.featured DESC, p.id DESC';

  const activePromotions = getActivePromotions();
  const rows = db.prepare(sql).all(...params).map((r) => hydrateProduct(r, activePromotions));
  res.json(rows);
});

app.get('/api/products/:id', (req, res) => {
  const row = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `)
    .get(Number(req.params.id));

  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json(hydrateProduct(row, getActivePromotions()));
});

// Create order
app.post('/api/orders', checkoutLimiter, (req, res) => {
  const {
    customer_name,
    customer_phone,
    customer_email = '',
    address_line,
    city = '',
    state = '',
    pincode = '',
    instructions = '',
    items = [],
    payment_method = 'WHATSAPP_BILL',
    gift_wrap = false,
    shipping_method = 'PAN_INDIA_AIR',
    dpdp_consent = true,
    live_terms_accepted = true,
    marketing_email_optin = false,
  } = req.body || {};

  if (payment_method === 'COD') {
    return res.status(400).json({ error: 'Cash on Delivery is unavailable for live aquatic plants. Please choose Online UPI / WhatsApp.' });
  }
  if (!customer_name?.trim() || !customer_phone?.trim() || !address_line?.trim()) {
    return res.status(400).json({ error: 'Name, WhatsApp/mobile number, and delivery address are required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Cart is empty.' });
  }

  const settings = getSettingsObj();
  const deliveryFeeBase = Number(settings.delivery_charge || 190);
  const freeAbove = Number(settings.free_delivery_above || 0);
  const activePromotions = getActivePromotions();

  // Re-verify prices & active timed/festival offers from DB
  const verifiedItems = [];
  let itemTotal = 0;

  for (const item of items) {
    const qty = Math.max(1, Number(item.qty || 1));
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(item.productId));
    if (!prod) continue;
    if (prod.is_frozen) {
      return res.status(400).json({ error: `"${prod.name}" is temporarily frozen / unavailable.` });
    }
    const hydrated = hydrateProduct(prod, activePromotions);
    const unitPrice = Number(hydrated.effective_price);
    verifiedItems.push({
      productId: prod.id,
      name: prod.name,
      price: unitPrice,
      mrp: prod.mrp ? Number(prod.mrp) : (unitPrice < Number(prod.price) ? Number(prod.price) : null),
      qty,
      image: hydrated.images[0] || '',
    });
    itemTotal += unitPrice * qty;
  }

  if (verifiedItems.length === 0) {
    return res.status(400).json({ error: 'No valid products found in order.' });
  }

  const deliveryCharge =
    shipping_method === 'MUMBAI_PORTER'
      ? 0
      : freeAbove > 0 && itemTotal >= freeAbove
      ? 0
      : deliveryFeeBase;
  const giftWrapFee = gift_wrap ? Number(settings.gift_wrap_fee || 99) : 0;

  // Check verified email discount eligibility (server-verified in email_codes OR returning verified customer profile)
  const cleanEmail = String(customer_email || '').trim().toLowerCase();
  let emailVerified = 0;
  let emailDiscountAmount = 0;
  if (cleanEmail && String(settings.email_discount_enabled || 'true') === 'true') {
    const validEmail = db
      .prepare(
        'SELECT * FROM email_codes WHERE LOWER(email) = ? AND verified = 1 AND expires_at > ? ORDER BY id DESC LIMIT 1'
      )
      .get(cleanEmail, Date.now() - 24 * 60 * 60 * 1000);
    const knownVerifiedCust = db
      .prepare('SELECT id FROM customers WHERE LOWER(email) = ? AND email_verified = 1 LIMIT 1')
      .get(cleanEmail);
    if (validEmail || knownVerifiedCust) {
      emailVerified = 1;
      const pct = Math.min(30, Math.max(0, Number(validEmail?.discount_percent || settings.email_discount_percent || 5)));
      emailDiscountAmount = Math.round((itemTotal * pct) / 100);
    }
  }

  const grandTotal = Math.max(0, itemTotal - emailDiscountAmount) + deliveryCharge + giftWrapFee;

  const freeGiftMin = Number(settings.free_gift_threshold || 600);
  const vipBonusMin = Number(settings.vip_bonus_threshold || 1500);
  const unlockedGifts = [];
  if (freeGiftMin > 0 && itemTotal >= freeGiftMin && settings.free_gift_name) {
    unlockedGifts.push(settings.free_gift_name);
  }
  if (vipBonusMin > 0 && itemTotal >= vipBonusMin && settings.vip_bonus_name) {
    unlockedGifts.push(settings.vip_bonus_name);
  }
  const freeGiftStr = unlockedGifts.join(' + ');

  let orderNumber = generateOrderNumber();
  let shortCode = generateShortCode(8);
  while (db.prepare('SELECT 1 FROM orders WHERE order_number = ? OR short_code = ?').get(orderNumber, shortCode)) {
    orderNumber = generateOrderNumber();
    shortCode = generateShortCode(8);
  }

  const waVerifiedInitial = String(settings.require_human_wa_before_qr || 'true') === 'true' ? 0 : 1;

  db.prepare(`
    INSERT INTO orders (
      order_number, short_code, customer_name, customer_phone, customer_email,
      address_line, city, state, pincode, instructions,
      items, item_total, delivery_charge, grand_total,
      payment_method, payment_status, order_status, wa_verified, split_payments,
      free_gift_included, gift_wrap, gift_wrap_fee, shipping_method,
      email_verified, email_discount_amount, dpdp_consent, live_terms_accepted, marketing_email_optin
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNPAID', 'PLACED', ?, '[]', ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    orderNumber,
    shortCode,
    customer_name.trim(),
    customer_phone.trim(),
    cleanEmail,
    address_line.trim(),
    String(city).trim(),
    String(state).trim(),
    String(pincode).trim(),
    String(instructions).trim(),
    JSON.stringify(verifiedItems),
    itemTotal,
    deliveryCharge,
    grandTotal,
    payment_method,
    waVerifiedInitial,
    freeGiftStr,
    gift_wrap ? 1 : 0,
    giftWrapFee,
    shipping_method,
    emailVerified,
    emailDiscountAmount,
    dpdp_consent ? 1 : 0,
    live_terms_accepted ? 1 : 0,
    marketing_email_optin ? 1 : 0
  );

  // Upsert customer CRM profile with contact details, platform classification, address, order count & total amount
  const phoneDigits = String(customer_phone || '').replace(/\D/g, '');
  const custKey = phoneDigits.length >= 10 ? phoneDigits.slice(-10) : customer_phone.trim();
  const traffic = classifyTrafficSignal(req);
  const reqAuthProvider = String(req.body?.auth_platform || '').trim();
  if (custKey) {
    const existingCust = db.prepare('SELECT id FROM customers WHERE phone = ?').get(custKey);
    const nowIso = new Date().toISOString();
    const marketingFlag = marketing_email_optin ? 1 : 0;
    const platformLabel = reqAuthProvider || (emailVerified ? 'email_otp' : 'WhatsApp Direct');
    if (!existingCust) {
      db.prepare(`
        INSERT INTO customers (phone, name, email, address_line, city, state, pincode, total_orders, total_spent, email_verified, marketing_email_optin, auth_platform, traffic_type, user_agent, last_order_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        custKey,
        customer_name.trim(),
        cleanEmail,
        address_line.trim(),
        String(city).trim(),
        String(state).trim(),
        String(pincode).trim(),
        grandTotal,
        emailVerified,
        marketingFlag,
        platformLabel,
        traffic.trafficType,
        traffic.userAgent,
        nowIso,
        nowIso
      );
    } else {
      db.prepare(`
        UPDATE customers
        SET name = COALESCE(NULLIF(?, ''), name),
            email = COALESCE(NULLIF(?, ''), email),
            address_line = COALESCE(NULLIF(?, ''), address_line),
            city = COALESCE(NULLIF(?, ''), city),
            state = COALESCE(NULLIF(?, ''), state),
            pincode = COALESCE(NULLIF(?, ''), pincode),
            total_orders = total_orders + 1,
            total_spent = total_spent + ?,
            email_verified = CASE WHEN ? = 1 THEN 1 ELSE email_verified END,
            marketing_email_optin = CASE WHEN ? = 1 THEN 1 ELSE marketing_email_optin END,
            auth_platform = CASE WHEN COALESCE(auth_platform, '') IN ('', 'WhatsApp Direct') THEN ? ELSE auth_platform END,
            traffic_type = ?,
            user_agent = COALESCE(NULLIF(?, ''), user_agent),
            last_order_at = ?,
            updated_at = ?
        WHERE id = ?
      `).run(
        customer_name.trim(),
        cleanEmail,
        address_line.trim(),
        String(city).trim(),
        String(state).trim(),
        String(pincode).trim(),
        grandTotal,
        emailVerified,
        marketingFlag,
        platformLabel,
        traffic.trafficType,
        traffic.userAgent,
        nowIso,
        nowIso,
        existingCust.id
      );
    }
  }

  const created = hydrateOrder(db.prepare('SELECT * FROM orders WHERE short_code = ?').get(shortCode));

  if (String(settings.telegram_notify_orders || 'true') === 'true') {
    const itemSummary = verifiedItems.map((i) => `• ${i.qty} × ${escapeHtml(i.name)} (₹${i.price * i.qty})`).join('\n');
    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const msg = [
      `🪷 <b>New Order #${escapeHtml(created.order_number)}</b>`,
      `<b>Total:</b> ₹${created.grand_total} (${escapeHtml(created.payment_method)})`,
      `<b>Customer:</b> ${escapeHtml(created.customer_name)} (+91 ${escapeHtml(created.customer_phone)})${
        created.customer_email ? ` • ${escapeHtml(created.customer_email)}` : ''
      }`,
      `<b>Address:</b> ${escapeHtml([created.address_line, created.city, created.state, created.pincode].filter(Boolean).join(', '))}`,
      '',
      `<b>Items:</b>`,
      itemSummary,
      '',
      `🔗 Order Link: ${origin}/order-status/${created.short_code}`,
    ].join('\n');
    sendTelegramMessage(msg, settings).catch(() => {});
  }

  res.status(201).json(created);
});

// Lookup order by short_code or order_number
app.get('/api/health', (_req, res) => {
  try {
    const productsCount = db.prepare('SELECT COUNT(*) as cnt FROM products').get().cnt;
    const ordersCount = db.prepare('SELECT COUNT(*) as cnt FROM orders').get().cnt;
    const memMb = Math.round(process.memoryUsage().rss / (1024 * 1024));
    res.json({
      ok: true,
      status: 'UP',
      service: 'MoonStar Cart Aqua',
      uptimeSeconds: Math.round(process.uptime()),
      memoryMb: memMb,
      dbConnected: true,
      productsCount,
      ordersCount,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ ok: false, status: 'DOWN', error: err.message });
  }
});

// Lookup order by short_code or order_number
app.get('/api/orders/:code', (req, res) => {
  const code = String(req.params.code || '').trim();
  const row = db
    .prepare('SELECT * FROM orders WHERE short_code = ? OR order_number = ?')
    .get(code, code);
  if (!row) return res.status(404).json({ error: 'Order not found' });
  res.json(hydrateOrder(row));
});

// Customer tracks orders by phone number
app.get('/api/orders-by-phone/:phone', (req, res) => {
  const digits = String(req.params.phone || '').replace(/\D/g, '');
  if (digits.length < 8) {
    return res.status(400).json({ error: 'Enter at least 8 digits of your mobile number.' });
  }
  const rows = db
    .prepare('SELECT * FROM orders ORDER BY id DESC')
    .all()
    .filter((r) => String(r.customer_phone).replace(/\D/g, '').endsWith(digits.slice(-10)))
    .map(hydrateOrder);
  res.json(rows);
});

// Customer submits UTR / payment proof (supports both single payment and UPI Split Pay parts)
app.post('/api/orders/:code/submit-utr', (req, res) => {
  const code = String(req.params.code || '').trim();
  const utr = String(req.body?.utr_number || '').trim();
  const partIndex = req.body?.partIndex !== undefined ? Number(req.body.partIndex) : null;
  const partAmount = req.body?.amount !== undefined ? Number(req.body.amount) : null;

  if (!utr || utr.length < 4) {
    return res.status(400).json({ error: 'Please enter a valid UPI transaction / UTR reference number.' });
  }
  const row = db.prepare('SELECT * FROM orders WHERE short_code = ? OR order_number = ?').get(code, code);
  if (!row) return res.status(404).json({ error: 'Order not found' });

  let splits = [];
  try {
    splits = JSON.parse(row.split_payments || '[]');
  } catch {
    splits = [];
  }

  let nextUtrDisplay = utr;
  if (partIndex !== null && partAmount) {
    const existingIdx = splits.findIndex((s) => Number(s.part) === partIndex);
    const entry = {
      part: partIndex,
      amount: partAmount,
      utr,
      status: 'VERIFICATION_PENDING',
      submitted_at: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      splits[existingIdx] = entry;
    } else {
      splits.push(entry);
    }
    splits.sort((a, b) => Number(a.part) - Number(b.part));
    nextUtrDisplay = splits.map((s) => `P${s.part}(₹${s.amount}):${s.utr}`).join(' | ');
  }

  db.prepare(`
    UPDATE orders
    SET utr_number = ?, payment_status = 'VERIFICATION_PENDING', split_payments = ?
    WHERE id = ?
  `).run(nextUtrDisplay, JSON.stringify(splits), row.id);

  const updated = hydrateOrder(db.prepare('SELECT * FROM orders WHERE id = ?').get(row.id));

  const settings = getSettingsObj();
  if (String(settings.telegram_notify_utr || 'true') === 'true') {
    const splitNote = partIndex !== null && partAmount ? ` (Split Part ${partIndex}: ₹${partAmount})` : '';
    const msg = [
      `💸 <b>UPI Payment UTR Submitted!${escapeHtml(splitNote)}</b>`,
      `<b>Order:</b> #${escapeHtml(updated.order_number)} (Total ₹${updated.grand_total})`,
      `<b>Customer:</b> ${escapeHtml(updated.customer_name)} (${escapeHtml(updated.customer_phone)})`,
      `<b>UTR Ref:</b> <code>${escapeHtml(utr)}</code>`,
      `⏰ Reminder: Verify bank receipt and pack plants!`,
    ].join('\n');
    sendTelegramMessage(msg, settings).catch(() => {});
  }

  res.json(updated);
});

// =========================================================
// FREE EMAIL VERIFICATION DISCOUNT (Brevo / Resend / Screen) & INDIA DPDPA 2023
// =========================================================
app.post('/api/email-discount/send', verificationLimiter, async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const settings = getSettingsObj();
  if (String(settings.email_discount_enabled || 'true') !== 'true') {
    return res.status(400).json({ error: 'Email verification discount is currently disabled.' });
  }

  const pct = Math.min(30, Math.max(1, Number(settings.email_discount_percent || 5)));
  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = Date.now() + 10 * 60 * 1000;
  db.prepare('INSERT INTO email_codes (email, code, discount_percent, expires_at) VALUES (?, ?, ?, ?)').run(
    email,
    code,
    pct,
    expiresAt
  );

  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const provider = settings.email_provider || 'free_screen';
  const senderFrom = settings.email_sender_from || 'hello@moonstaraqua.in';
  const subject = `Your ${pct}% OFF Code (${code}) — ${storeName}`;
  const textBody = `Hi! Your ${storeName} Email Verification Code is ${code}. Verify this code at checkout to unlock ${pct}% OFF your live aquatic plants order!`;

  if (provider === 'brevo' && settings.brevo_api_key) {
    try {
      const r = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': settings.brevo_api_key.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: storeName, email: senderFrom },
          to: [{ email }],
          subject,
          textContent: textBody,
        }),
      });
      if (!r.ok) {
        const err = await r.text();
        return res.status(502).json({ error: `Brevo email error: ${err}` });
      }
      return res.json({ ok: true, provider: 'brevo', discountPercent: pct });
    } catch (e) {
      return res.status(502).json({ error: `Brevo unreachable: ${e.message}` });
    }
  }

  if (provider === 'resend' && settings.resend_api_key) {
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${settings.resend_api_key.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${storeName} <${senderFrom}>`,
          to: [email],
          subject,
          text: textBody,
        }),
      });
      if (!r.ok) {
        const err = await r.text();
        return res.status(502).json({ error: `Resend email error: ${err}` });
      }
      return res.json({ ok: true, provider: 'resend', discountPercent: pct });
    } catch (e) {
      return res.status(502).json({ error: `Resend unreachable: ${e.message}` });
    }
  }

  if (String(settings.telegram_notify_otp || 'true') === 'true') {
    sendTelegramMessage(
      `📧 <b>Email Discount OTP</b>\n<b>Email:</b> ${escapeHtml(email)}\n<b>Code:</b> <code>${code}</code> (${pct}% OFF)`,
      settings
    ).catch(() => {});
  }

  res.json({ ok: true, provider: 'free_screen', discountPercent: pct, dev_code: code });
});

app.get('/api/customer-email-status', verificationLimiter, (req, res) => {
  const email = String(req.query?.email || '').trim().toLowerCase();
  const settings = getSettingsObj();
  const pct = Number(settings.email_discount_percent || 5);
  if (!email) return res.json({ email_verified: false, discount_percent: pct });
  const verifiedCode = db
    .prepare('SELECT id FROM email_codes WHERE LOWER(email) = ? AND verified = 1 LIMIT 1')
    .get(email);
  const verifiedCust = db
    .prepare('SELECT id FROM customers WHERE LOWER(email) = ? AND email_verified = 1 LIMIT 1')
    .get(email);
  res.json({ email_verified: Boolean(verifiedCode || verifiedCust), discount_percent: pct });
});

app.post('/api/email-discount/verify', verificationLimiter, (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  if (!email || !code) {
    return res.status(400).json({ error: 'Email and 6-digit code are required.' });
  }
  const row = db
    .prepare('SELECT * FROM email_codes WHERE LOWER(email) = ? ORDER BY id DESC LIMIT 1')
    .get(email);
  if (!row) return res.status(400).json({ error: 'Request an email verification code first.' });
  if (Date.now() > Number(row.expires_at)) {
    return res.status(400).json({ error: 'Verification code expired. Please request a fresh code.' });
  }
  if (row.attempts >= 5) {
    return res.status(429).json({ error: 'Too many failed attempts. Please request a fresh code.' });
  }
  if (row.code !== code) {
    db.prepare('UPDATE email_codes SET attempts = attempts + 1 WHERE id = ?').run(row.id);
    return res.status(400).json({ error: 'Incorrect verification code.' });
  }
  db.prepare('UPDATE email_codes SET verified = 1 WHERE id = ?').run(row.id);
  res.json({
    ok: true,
    verified: true,
    email,
    discountPercent: Number(row.discount_percent || 5),
  });
});

const dpdpVaultPath = path.join(rootDir, 'data', 'dpdp-compliance-vault.ndjson');

function getVaultKey() {
  const pin = getSettingsObj().admin_pin || 'lotus123';
  return crypto.createHash('sha256').update(`moonstar-dpdp-vault-v1:${pin}`).digest();
}

function encryptVaultPayload(obj) {
  const key = getVaultKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(obj), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    alg: 'aes-256-gcm',
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64'),
    archived_at: new Date().toISOString(),
  };
}

function decryptVaultLine(line) {
  const entry = JSON.parse(line);
  const key = getVaultKey();
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(entry.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(entry.tag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(entry.data, 'base64')),
    decipher.final(),
  ]).toString('utf8');
  return { archived_at: entry.archived_at, digest: entry.digest || '', payload: JSON.parse(plain) };
}

function readVaultCount() {
  if (!fs.existsSync(dpdpVaultPath)) return 0;
  return fs.readFileSync(dpdpVaultPath, 'utf8').split('\n').filter((l) => l.trim()).length;
}

async function archiveAndEraseCustomerPii({ phone = '', email = '', requestId = null, reason = 'DPDPA 2023 User Erasure' }) {
  const cleanPhone = String(phone || '').replace(/\D/g, '').slice(-10);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const nowIso = new Date().toISOString();

  const custRows = [];
  if (cleanPhone) {
    custRows.push(...db.prepare('SELECT * FROM customers WHERE phone = ?').all(cleanPhone));
  }
  if (cleanEmail) {
    for (const r of db.prepare('SELECT * FROM customers WHERE LOWER(email) = ?').all(cleanEmail)) {
      if (!custRows.some((x) => x.id === r.id)) custRows.push(r);
    }
  }

  const acctRows = [];
  if (cleanPhone) {
    acctRows.push(...db.prepare('SELECT * FROM customer_accounts WHERE phone = ?').all(cleanPhone));
  }
  if (cleanEmail) {
    for (const r of db.prepare('SELECT * FROM customer_accounts WHERE LOWER(email) = ?').all(cleanEmail)) {
      if (!acctRows.some((x) => x.id === r.id)) acctRows.push(r);
    }
  }

  const orderRows = [];
  if (cleanPhone) {
    orderRows.push(
      ...db
        .prepare("SELECT id, order_number, short_code, customer_name, customer_phone, customer_email, address_line, city, state, pincode, grand_total, payment_status, created_at FROM orders WHERE customer_phone LIKE ?")
        .all(`%${cleanPhone}%`)
    );
  }
  if (cleanEmail) {
    for (const r of db
      .prepare('SELECT id, order_number, short_code, customer_name, customer_phone, customer_email, address_line, city, state, pincode, grand_total, payment_status, created_at FROM orders WHERE LOWER(customer_email) = ?')
      .all(cleanEmail)) {
      if (!orderRows.some((x) => x.id === r.id)) orderRows.push(r);
    }
  }

  const snapshot = {
    retention_basis: 'India GST / Accounting / Courier Claim & DPDP 2023 Compliance Audit Ledger',
    erased_at: nowIso,
    reason,
    request_id: requestId,
    subject_digest: crypto
      .createHash('sha256')
      .update(`${cleanPhone}|${cleanEmail}`)
      .digest('hex'),
    customer_profiles: custRows,
    verified_accounts: acctRows.map((a) => ({ id: a.id, name: a.name, email: a.email, phone: a.phone, auth_provider: a.auth_provider })),
    tax_invoice_orders: orderRows,
  };

  const encryptedEnvelope = {
    ...encryptVaultPayload(snapshot),
    digest: snapshot.subject_digest,
    order_count: orderRows.length,
  };
  fs.mkdirSync(path.dirname(dpdpVaultPath), { recursive: true });
  fs.appendFileSync(dpdpVaultPath, `${JSON.stringify(encryptedEnvelope)}\n`, 'utf8');

  // Optional zero-cost remote archive webhook (e.g. Google Apps Script -> private Google Drive)
  const settings = getSettingsObj();
  if (settings.dpdp_webhook_url) {
    fetch(settings.dpdp_webhook_url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(encryptedEnvelope),
    }).catch(() => {});
  }

  // Live operational erasure across all active tables
  for (const c of custRows) {
    db.prepare('DELETE FROM customers WHERE id = ?').run(c.id);
  }
  for (const a of acctRows) {
    db.prepare("UPDATE site_reviews SET author_name = 'Former Customer (Erased)', author_email = '', account_id = NULL WHERE account_id = ?").run(a.id);
    db.prepare('DELETE FROM customer_accounts WHERE id = ?').run(a.id);
  }
  if (cleanEmail) {
    db.prepare('DELETE FROM email_codes WHERE LOWER(email) = ?').run(cleanEmail);
    db.prepare("UPDATE site_reviews SET author_name = 'Former Customer (Erased)', author_email = '', account_id = NULL WHERE LOWER(author_email) = ?").run(cleanEmail);
  }
  if (cleanPhone) {
    db.prepare('DELETE FROM otp_codes WHERE phone = ?').run(cleanPhone);
    db.prepare('DELETE FROM community_events WHERE customer_phone = ?').run(cleanPhone);
  }
  for (const o of orderRows) {
    db.prepare(`
      UPDATE orders
      SET customer_name = 'Erased Customer (DPDP)',
          customer_phone = ?,
          customer_email = '',
          address_line = '[Erased per DPDPA 2023]',
          city = '[Erased]',
          state = '',
          pincode = '',
          instructions = ''
      WHERE id = ?
    `).run(`ERASED-${cleanPhone.slice(-4) || '0000'}`, o.id);
  }
  if (requestId) {
    db.prepare("UPDATE dpdp_requests SET status = 'ERASED_AND_ARCHIVED' WHERE id = ?").run(Number(requestId));
  }

  return {
    erased_profiles: custRows.length,
    erased_accounts: acctRows.length,
    anonymized_orders: orderRows.length,
    vault_count: readVaultCount(),
    subject_digest: snapshot.subject_digest,
  };
}

app.post('/api/dpdp/request', verificationLimiter, (req, res) => {
  const phone = String(req.body?.phone || '').replace(/\D/g, '').slice(-10);
  const email = String(req.body?.email || '').trim().toLowerCase();
  const requestType = String(req.body?.request_type || 'ACCESS').toUpperCase();
  const details = String(req.body?.details || '').trim();
  if (!phone && !email) {
    return res.status(400).json({ error: 'Enter your mobile number or email to look up or submit a DPDP request.' });
  }

  db.prepare('INSERT INTO dpdp_requests (phone, email, request_type, status, details) VALUES (?, ?, ?, ?, ?)').run(
    phone,
    email,
    requestType,
    requestType === 'ACCESS' ? 'COMPLETED' : 'OPEN',
    details
  );

  const settings = getSettingsObj();
  if (requestType !== 'ACCESS') {
    sendTelegramMessage(
      `🛡️ <b>DPDP 2023 ${escapeHtml(requestType)} Request</b>\n<b>Phone:</b> ${escapeHtml(phone || '-')}\n<b>Email:</b> ${escapeHtml(email || '-')}\n<b>Details:</b> ${escapeHtml(details || 'None')}\n\nProcess in local Admin → Customers / Settings.`,
      settings
    ).catch(() => {});
  }

  const matchedCustomer = phone
    ? db
        .prepare('SELECT name, phone, email, address_line, city, state, pincode, total_orders, total_spent FROM customers WHERE phone = ?')
        .get(phone)
    : db
        .prepare('SELECT name, phone, email, address_line, city, state, pincode, total_orders, total_spent FROM customers WHERE LOWER(email) = ?')
        .get(email);

  res.json({
    ok: true,
    request_type: requestType,
    customer_data: matchedCustomer || null,
    message:
      requestType === 'ACCESS'
        ? matchedCustomer
          ? 'Your stored personal data summary was retrieved below.'
          : 'No stored customer profile found matching that mobile/email.'
        : 'Your DPDPA 2023 erasure request has been logged. Once confirmed, personal details are wiped from active systems and tax/legal records are moved to an encrypted cold compliance ledger.',
  });
});

app.get('/api/admin/dpdp/requests', checkAdminAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM dpdp_requests ORDER BY id DESC LIMIT 100').all();
  res.json({ requests: rows, vault_count: readVaultCount() });
});

app.post('/api/admin/dpdp/process-erasure', checkAdminAuth, async (req, res) => {
  const { requestId = null, phone = '', email = '', reason = 'DPDPA 2023 User Erasure' } = req.body || {};
  let targetPhone = phone;
  let targetEmail = email;
  if (requestId && !targetPhone && !targetEmail) {
    const reqRow = db.prepare('SELECT * FROM dpdp_requests WHERE id = ?').get(Number(requestId));
    if (reqRow) {
      targetPhone = reqRow.phone;
      targetEmail = reqRow.email;
    }
  }
  if (!String(targetPhone || '').trim() && !String(targetEmail || '').trim()) {
    return res.status(400).json({ error: 'Phone or email is required to run DPDP erasure.' });
  }
  const summary = await archiveAndEraseCustomerPii({
    phone: targetPhone,
    email: targetEmail,
    requestId,
    reason,
  });
  res.json({ ok: true, ...summary });
});

app.get('/api/admin/dpdp/vault-export', checkAdminAuth, (_req, res) => {
  const lines = fs.existsSync(dpdpVaultPath)
    ? fs.readFileSync(dpdpVaultPath, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l))
    : [];
  res.setHeader('Content-Disposition', 'attachment; filename="moonstar-dpdp-encrypted-vault.json"');
  res.json({
    exported_at: new Date().toISOString(),
    encryption: 'AES-256-GCM (derived from Owner Admin PIN)',
    entries: lines,
  });
});

app.post('/api/admin/dpdp/vault-decrypt', checkAdminAuth, (_req, res) => {
  if (!fs.existsSync(dpdpVaultPath)) {
    return res.json({ entries: [] });
  }
  const lines = fs.readFileSync(dpdpVaultPath, 'utf8').split('\n').filter((l) => l.trim());
  const decrypted = [];
  for (const line of lines) {
    try {
      decrypted.push(decryptVaultLine(line));
    } catch {
      decrypted.push({ error: 'Key changed (decrypt with PIN that created this entry)', raw_preview: line.slice(0, 60) });
    }
  }
  res.json({ entries: decrypted });
});

// --- ADMIN ROUTES ---

app.post('/api/admin/login', adminLoginLimiter, (req, res) => {
  if (!isLocalOwnerRequest(req)) {
    return res.status(403).json({ error: 'Owner Admin panel is only accessible on the local store computer.' });
  }
  const pin = String(req.body?.pin || '');
  const currentPin = getSettingsObj().admin_pin || 'lotus123';
  if (pin !== currentPin) {
    return res.status(401).json({ error: 'Incorrect Admin PIN' });
  }
  res.json({ ok: true });
});

app.post('/api/admin/upload', checkAdminAuth, upload.fields([{ name: 'file', maxCount: 1 }, { name: 'image', maxCount: 1 }]), (req, res) => {
  const uploaded = req.files?.file?.[0] || req.files?.image?.[0];
  if (!uploaded) {
    return res.status(400).json({ error: 'No image or video file provided' });
  }
  const kind = String(uploaded.mimetype || '').startsWith('video/') ? 'video' : 'image';
  res.json({ url: `/uploads/${uploaded.filename}`, kind });
});

app.post('/api/admin/categories', checkAdminAuth, (req, res) => {
  const { name, emoji = '🌿', sort_order = 99 } = req.body || {};
  if (!name?.trim()) return res.status(400).json({ error: 'Category name is required' });

  let slug = slugify(name);
  if (db.prepare('SELECT 1 FROM categories WHERE slug = ?').get(slug)) {
    slug = `${slug}-${crypto.randomBytes(2).toString('hex')}`;
  }

  const info = db
    .prepare('INSERT INTO categories (name, slug, emoji, sort_order) VALUES (?, ?, ?, ?)')
    .run(name.trim(), slug, emoji || '🌿', Number(sort_order || 99));

  const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json(created);
});

app.put('/api/admin/categories/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const { name, emoji, sort_order } = req.body || {};
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Category not found' });

  db.prepare('UPDATE categories SET name = ?, emoji = ?, sort_order = ? WHERE id = ?').run(
    name?.trim() || existing.name,
    emoji ?? existing.emoji,
    sort_order !== undefined ? Number(sort_order) : existing.sort_order,
    id
  );
  res.json(db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
});

app.delete('/api/admin/categories/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.post('/api/admin/products', checkAdminAuth, (req, res) => {
  const {
    name,
    category_id,
    price,
    mrp = null,
    in_stock = true,
    stock_qty = 25,
    images = [],
    videos = [],
    tank_looks = [],
    description = '',
    care_notes = '',
    blog_article = '',
    featured = false,
    is_frozen = false,
    freeze_reason = '',
    is_best_seller = false,
    offer_badge = '',
    light_level = 'Low',
    co2_level = 'Low',
    difficulty = 'Easy',
    placement = 'Midground',
  } = req.body || {};

  if (!name?.trim() || price === undefined || Number(price) < 0) {
    return res.status(400).json({ error: 'Product name and valid price are required.' });
  }

  const cleanImages = Array.isArray(images) ? images.filter(Boolean) : [];
  const cleanVideos = Array.isArray(videos) ? videos.filter(Boolean) : [];
  const cleanTankLooks = Array.isArray(tank_looks)
    ? tank_looks
        .filter((t) => t && t.url)
        .slice(0, 12)
        .map((t) => ({ url: String(t.url), type: t.type === 'video' ? 'video' : 'image', caption: String(t.caption || '').trim() }))
    : [];

  const info = db
    .prepare(`
      INSERT INTO products (
        name, slug, category_id, price, mrp, in_stock, stock_qty,
        images, videos, tank_looks, description, care_notes, blog_article, featured, is_frozen, freeze_reason,
        is_best_seller, offer_badge, light_level, co2_level, difficulty, placement
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      name.trim(),
      slugify(name),
      category_id ? Number(category_id) : null,
      Number(price),
      mrp ? Number(mrp) : null,
      in_stock ? 1 : 0,
      Number(stock_qty || 0),
      JSON.stringify(cleanImages),
      JSON.stringify(cleanVideos),
      JSON.stringify(cleanTankLooks),
      String(description).trim(),
      String(care_notes).trim(),
      String(blog_article || '').trim(),
      featured ? 1 : 0,
      is_frozen ? 1 : 0,
      String(freeze_reason || '').trim(),
      is_best_seller ? 1 : 0,
      String(offer_badge || '').trim(),
      String(light_level || 'Low'),
      String(co2_level || 'Low'),
      String(difficulty || 'Easy'),
      String(placement || 'Midground')
    );

  const created = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `)
    .get(Number(info.lastInsertRowid));

  res.status(201).json(hydrateProduct(created, getActivePromotions()));
});

app.put('/api/admin/products/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found' });

  const b = req.body || {};
  const nextImages = Array.isArray(b.images) ? b.images.filter(Boolean) : JSON.parse(existing.images || '[]');
  const nextVideos = Array.isArray(b.videos) ? b.videos.filter(Boolean) : JSON.parse(existing.videos || '[]');
  const nextTankLooks = Array.isArray(b.tank_looks)
    ? b.tank_looks
        .filter((t) => t && t.url)
        .slice(0, 12)
        .map((t) => ({ url: String(t.url), type: t.type === 'video' ? 'video' : 'image', caption: String(t.caption || '').trim() }))
    : JSON.parse(existing.tank_looks || '[]');

  db.prepare(`
    UPDATE products
    SET name = ?, slug = ?, category_id = ?, price = ?, mrp = ?, in_stock = ?,
        stock_qty = ?, images = ?, videos = ?, tank_looks = ?, description = ?, care_notes = ?, blog_article = ?,
        featured = ?, is_frozen = ?, freeze_reason = ?, is_best_seller = ?, offer_badge = ?,
        light_level = ?, co2_level = ?, difficulty = ?, placement = ?
    WHERE id = ?
  `).run(
    b.name !== undefined ? String(b.name).trim() : existing.name,
    b.name !== undefined ? slugify(b.name) : existing.slug,
    b.category_id !== undefined ? (b.category_id ? Number(b.category_id) : null) : existing.category_id,
    b.price !== undefined ? Number(b.price) : existing.price,
    b.mrp !== undefined ? (b.mrp ? Number(b.mrp) : null) : existing.mrp,
    b.in_stock !== undefined ? (b.in_stock ? 1 : 0) : existing.in_stock,
    b.stock_qty !== undefined ? Number(b.stock_qty) : existing.stock_qty,
    JSON.stringify(nextImages),
    JSON.stringify(nextVideos),
    JSON.stringify(nextTankLooks),
    b.description !== undefined ? String(b.description).trim() : existing.description,
    b.care_notes !== undefined ? String(b.care_notes).trim() : existing.care_notes,
    b.blog_article !== undefined ? String(b.blog_article || '').trim() : (existing.blog_article || ''),
    b.featured !== undefined ? (b.featured ? 1 : 0) : existing.featured,
    b.is_frozen !== undefined ? (b.is_frozen ? 1 : 0) : existing.is_frozen,
    b.freeze_reason !== undefined ? String(b.freeze_reason || '').trim() : existing.freeze_reason,
    b.is_best_seller !== undefined ? (b.is_best_seller ? 1 : 0) : existing.is_best_seller,
    b.offer_badge !== undefined ? String(b.offer_badge).trim() : existing.offer_badge,
    b.light_level !== undefined ? String(b.light_level) : existing.light_level,
    b.co2_level !== undefined ? String(b.co2_level) : existing.co2_level,
    b.difficulty !== undefined ? String(b.difficulty) : existing.difficulty,
    b.placement !== undefined ? String(b.placement) : existing.placement,
    id
  );

  const updated = db
    .prepare(`
      SELECT p.*, c.name as category_name, c.slug as category_slug, c.emoji as category_emoji
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.id = ?
    `)
    .get(id);
  res.json(hydrateProduct(updated, getActivePromotions()));
});

app.delete('/api/admin/products/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/admin/promotions', checkAdminAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM promotions ORDER BY id DESC').all();
  res.json(
    rows.map((p) => ({
      ...p,
      enabled: Boolean(p.enabled),
      active_now: isPromotionActiveNow(p),
    }))
  );
});

app.post('/api/admin/promotions', checkAdminAuth, (req, res) => {
  const {
    title,
    subtitle = '',
    badge_text = 'OFFER',
    discount_percent = 0,
    target_type = 'ALL',
    target_category_id = null,
    start_date = '',
    end_date = '',
    days_of_week = '0,1,2,3,4,5,6',
    start_time = '00:00',
    end_time = '23:59',
    enabled = true,
  } = req.body || {};

  if (!title?.trim()) return res.status(400).json({ error: 'Offer / Festival title is required' });

  const info = db
    .prepare(`
      INSERT INTO promotions (
        title, subtitle, badge_text, discount_percent, target_type, target_category_id,
        start_date, end_date, days_of_week, start_time, end_time, enabled
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      title.trim(),
      String(subtitle).trim(),
      String(badge_text || 'OFFER').trim(),
      Number(discount_percent || 0),
      target_type,
      target_category_id ? Number(target_category_id) : null,
      String(start_date || '').trim(),
      String(end_date || '').trim(),
      String(days_of_week || '0,1,2,3,4,5,6').trim(),
      String(start_time || '00:00').trim(),
      String(end_time || '23:59').trim(),
      enabled ? 1 : 0
    );

  const created = db.prepare('SELECT * FROM promotions WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ ...created, enabled: Boolean(created.enabled), active_now: isPromotionActiveNow(created) });
});

app.put('/api/admin/promotions/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM promotions WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Promotion not found' });

  const b = req.body || {};
  db.prepare(`
    UPDATE promotions
    SET title = ?, subtitle = ?, badge_text = ?, discount_percent = ?, target_type = ?,
        target_category_id = ?, start_date = ?, end_date = ?, days_of_week = ?,
        start_time = ?, end_time = ?, enabled = ?
    WHERE id = ?
  `).run(
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.subtitle !== undefined ? String(b.subtitle).trim() : existing.subtitle,
    b.badge_text !== undefined ? String(b.badge_text).trim() : existing.badge_text,
    b.discount_percent !== undefined ? Number(b.discount_percent) : existing.discount_percent,
    b.target_type !== undefined ? b.target_type : existing.target_type,
    b.target_category_id !== undefined ? (b.target_category_id ? Number(b.target_category_id) : null) : existing.target_category_id,
    b.start_date !== undefined ? String(b.start_date).trim() : existing.start_date,
    b.end_date !== undefined ? String(b.end_date).trim() : existing.end_date,
    b.days_of_week !== undefined ? String(b.days_of_week).trim() : existing.days_of_week,
    b.start_time !== undefined ? String(b.start_time).trim() : existing.start_time,
    b.end_time !== undefined ? String(b.end_time).trim() : existing.end_time,
    b.enabled !== undefined ? (b.enabled ? 1 : 0) : existing.enabled,
    id
  );

  const updated = db.prepare('SELECT * FROM promotions WHERE id = ?').get(id);
  res.json({ ...updated, enabled: Boolean(updated.enabled), active_now: isPromotionActiveNow(updated) });
});

app.delete('/api/admin/promotions/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM promotions WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/admin/orders', checkAdminAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY id DESC').all().map(hydrateOrder);
  res.json(rows);
});

app.put('/api/admin/orders/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Order not found' });

  const { order_status, payment_status, wa_verified, split_payments } = req.body || {};
  db.prepare(
    'UPDATE orders SET order_status = ?, payment_status = ?, wa_verified = ?, split_payments = ? WHERE id = ?'
  ).run(
    order_status || existing.order_status,
    payment_status || existing.payment_status,
    wa_verified !== undefined ? (wa_verified ? 1 : 0) : existing.wa_verified,
    split_payments !== undefined ? JSON.stringify(split_payments) : existing.split_payments,
    id
  );
  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  res.json(hydrateOrder(updated));
});

app.get('/api/admin/otps', checkAdminAuth, (_req, res) => {
  const rows = db
    .prepare('SELECT id, phone, code, expires_at, verified, created_at FROM otp_codes ORDER BY id DESC LIMIT 30')
    .all();
  res.json(rows);
});

// Admin Customer Profiles CRM (remarks, kind/tags, reviews, past orders, contact & total spent)
function hydrateCustomerProfile(cust) {
  const digits = String(cust.phone || '').replace(/\D/g, '');
  const tail = digits.length >= 10 ? digits.slice(-10) : String(cust.phone || '').trim();
  const matchingOrders = tail
    ? db
        .prepare('SELECT * FROM orders WHERE customer_phone LIKE ? ORDER BY id DESC')
        .all(`%${tail}`)
        .map(hydrateOrder)
    : [];
  const totalOrders = matchingOrders.length || Number(cust.total_orders || 0);
  const totalSpent =
    matchingOrders.length > 0
      ? matchingOrders.reduce((acc, o) => acc + Number(o.grand_total || 0), 0)
      : Number(cust.total_spent || 0);
  return {
    ...cust,
    review_media_urls: JSON.parse(cust.review_media_urls || '[]'),
    total_orders: totalOrders,
    total_spent: totalSpent,
    past_orders: matchingOrders,
  };
}

app.get('/api/admin/customers', checkAdminAuth, (_req, res) => {
  const rows = db.prepare('SELECT * FROM customers ORDER BY last_order_at DESC, id DESC').all();
  res.json(rows.map(hydrateCustomerProfile));
});

app.post('/api/admin/customers', checkAdminAuth, (req, res) => {
  const b = req.body || {};
  const digits = String(b.phone || '').replace(/\D/g, '');
  const key = digits.length >= 10 ? digits.slice(-10) : String(b.phone || '').trim();
  if (!key || !b.name?.trim()) {
    return res.status(400).json({ error: 'Customer name and mobile number are required.' });
  }
  const existing = db.prepare('SELECT id FROM customers WHERE phone = ?').get(key);
  const nowIso = new Date().toISOString();
  if (existing) {
    db.prepare(`
      UPDATE customers
      SET name = ?, email = ?, address_line = ?, city = ?, state = ?, pincode = ?,
          tags = ?, remarks = ?, review_note = ?, auth_platform = ?, traffic_type = ?, updated_at = ?
      WHERE id = ?
    `).run(
      b.name.trim(),
      String(b.email || '').trim(),
      String(b.address_line || '').trim(),
      String(b.city || '').trim(),
      String(b.state || '').trim(),
      String(b.pincode || '').trim(),
      String(b.tags || '').trim(),
      String(b.remarks || '').trim(),
      String(b.review_note || '').trim(),
      String(b.auth_platform || 'WhatsApp Direct').trim(),
      String(b.traffic_type || 'Human Verified').trim(),
      nowIso,
      existing.id
    );
    const updated = db.prepare('SELECT * FROM customers WHERE id = ?').get(existing.id);
    return res.json(hydrateCustomerProfile(updated));
  }

  const info = db
    .prepare(`
      INSERT INTO customers (phone, name, email, address_line, city, state, pincode, tags, remarks, review_note, auth_platform, traffic_type, last_order_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      key,
      b.name.trim(),
      String(b.email || '').trim(),
      String(b.address_line || '').trim(),
      String(b.city || '').trim(),
      String(b.state || '').trim(),
      String(b.pincode || '').trim(),
      String(b.tags || '').trim(),
      String(b.remarks || '').trim(),
      String(b.review_note || '').trim(),
      String(b.auth_platform || 'WhatsApp Direct').trim(),
      String(b.traffic_type || 'Human Verified').trim(),
      nowIso,
      nowIso
    );
  const createdCust = db.prepare('SELECT * FROM customers WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json(hydrateCustomerProfile(createdCust));
});

app.put('/api/admin/customers/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Customer profile not found' });

  const b = req.body || {};
  db.prepare(`
    UPDATE customers
    SET name = ?, phone = ?, email = ?, address_line = ?, city = ?, state = ?, pincode = ?,
        tags = ?, remarks = ?, review_note = ?, auth_platform = ?, traffic_type = ?, updated_at = ?
    WHERE id = ?
  `).run(
    b.name !== undefined ? String(b.name).trim() : existing.name,
    b.phone !== undefined ? String(b.phone).trim() : existing.phone,
    b.email !== undefined ? String(b.email).trim() : existing.email,
    b.address_line !== undefined ? String(b.address_line).trim() : existing.address_line,
    b.city !== undefined ? String(b.city).trim() : existing.city,
    b.state !== undefined ? String(b.state).trim() : existing.state,
    b.pincode !== undefined ? String(b.pincode).trim() : existing.pincode,
    b.tags !== undefined ? String(b.tags).trim() : existing.tags,
    b.remarks !== undefined ? String(b.remarks).trim() : existing.remarks,
    b.review_note !== undefined ? String(b.review_note).trim() : existing.review_note,
    b.auth_platform !== undefined ? String(b.auth_platform).trim() : existing.auth_platform || 'WhatsApp Direct',
    b.traffic_type !== undefined ? String(b.traffic_type).trim() : existing.traffic_type || 'Human Verified',
    new Date().toISOString(),
    id
  );
  const updated = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  res.json(hydrateCustomerProfile(updated));
});

app.delete('/api/admin/customers/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM customers WHERE id = ?').run(id);
  res.json({ ok: true });
});

// =========================================================
// VERIFIED REVIEWER ACCOUNTS (Google / Facebook / Telegram / Phone / Email) & AI TRAFFIC CLASSIFICATION
// =========================================================
function classifyTrafficSignal(req) {
  const ua = String(req.get('user-agent') || '').slice(0, 260);
  const lower = ua.toLowerCase();
  const explicitAgentHeader = String(req.headers['x-ai-agent'] || '').trim();
  const botPatterns = [
    'gptbot',
    'chatgpt',
    'oai-searchbot',
    'claudebot',
    'anthropic',
    'perplexity',
    'google-extended',
    'curl/',
    'wget/',
    'python-requests',
    'aiohttp',
    'axios/',
    'node-fetch',
    'undici',
    'playwright',
    'puppeteer',
    'selenium',
    'headlesschrome',
    'phantomjs',
    'bot',
    'crawler',
    'spider',
  ];
  const isAutomated = Boolean(explicitAgentHeader) || !ua || botPatterns.some((p) => lower.includes(p));
  return {
    trafficType: isAutomated ? 'AI Agent / Automated' : 'Human Verified',
    userAgent: ua,
  };
}

function syncVerifiedAccountToCustomerCrm(account, { phone = '', email = '', provider = 'email', trafficType = 'Human Verified', userAgent = '' }) {
  const cleanEmail = String(email || account?.email || '').trim().toLowerCase();
  const cleanPhone = String(phone || account?.phone || '').replace(/\D/g, '').slice(-10);
  const crmKey = cleanPhone || cleanEmail || `${provider}:${account?.id || Date.now()}`;
  const nowIso = new Date().toISOString();
  const platformTag = `Auth: ${provider}`;
  let existing = cleanPhone ? db.prepare('SELECT * FROM customers WHERE phone = ?').get(cleanPhone) : null;
  if (!existing && cleanEmail) {
    existing = db.prepare('SELECT * FROM customers WHERE LOWER(email) = ?').get(cleanEmail);
  }
  if (!existing) {
    existing = db.prepare('SELECT * FROM customers WHERE phone = ?').get(crmKey);
  }

  if (!existing) {
    db.prepare(`
      INSERT INTO customers (phone, name, email, tags, email_verified, auth_platform, traffic_type, user_agent, last_order_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      crmKey,
      account?.name || 'Verified Customer',
      cleanEmail.endsWith('.local') ? '' : cleanEmail,
      platformTag,
      provider === 'email' || provider === 'google' ? 1 : 0,
      provider,
      trafficType,
      userAgent,
      nowIso,
      nowIso
    );
  } else {
    const existingTags = String(existing.tags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (!existingTags.includes(platformTag)) existingTags.push(platformTag);
    db.prepare(`
      UPDATE customers
      SET name = COALESCE(NULLIF(?, ''), name),
          email = COALESCE(NULLIF(?, ''), email),
          tags = ?,
          auth_platform = ?,
          traffic_type = ?,
          user_agent = COALESCE(NULLIF(?, ''), user_agent),
          email_verified = CASE WHEN ? IN ('email', 'google') THEN 1 ELSE email_verified END,
          updated_at = ?
      WHERE id = ?
    `).run(
      account?.name || '',
      cleanEmail.endsWith('.local') ? '' : cleanEmail,
      existingTags.join(', '),
      provider,
      trafficType,
      userAgent,
      provider,
      nowIso,
      existing.id
    );
  }
}

function getHmacSecret() {
  const pin = getSettingsObj().admin_pin || 'lotus123';
  return crypto.createHash('sha256').update(`moonstar-cart-aqua:${pin}`).digest('hex');
}

function signAccountToken(account) {
  const payload = Buffer.from(
    JSON.stringify({ id: account.id, email: account.email, name: account.name, provider: account.auth_provider, exp: Date.now() + 30 * 24 * 3600 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getHmacSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function parseAccountToken(token) {
  if (!token || !String(token).includes('.')) return null;
  const [payload, sig] = String(token).split('.');
  const expected = crypto.createHmac('sha256', getHmacSecret()).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed?.id || Date.now() > Number(parsed.exp || 0)) return null;
    const row = db.prepare('SELECT * FROM customer_accounts WHERE id = ?').get(Number(parsed.id));
    return row || null;
  } catch {
    return null;
  }
}

function requireVerifiedAccount(req, res, next) {
  const token = String(req.headers['x-account-token'] || '');
  const account = parseAccountToken(token);
  if (!account) {
    return res.status(401).json({ error: 'Verify via Google, Telegram, Phone OTP, Email OTP, or Facebook first.' });
  }
  req.verifiedAccount = account;
  next();
}

function publicAccountShape(account) {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    phone: account.phone || '',
    auth_provider: account.auth_provider,
    telegram_username: account.telegram_username || '',
    traffic_type: account.traffic_type || 'Human Verified',
    whatsapp_community_joined: Boolean(account.whatsapp_community_joined),
  };
}

app.get('/api/auth/me', (req, res) => {
  const account = parseAccountToken(req.headers['x-account-token']);
  if (!account) return res.json({ authenticated: false, account: null });
  res.json({
    authenticated: true,
    account: publicAccountShape(account),
  });
});

app.post('/api/auth/email-verify-account', verificationLimiter, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  if (!name || !email || !code) {
    return res.status(400).json({ error: 'Name, email, and 6-digit code are required.' });
  }
  const row = db.prepare('SELECT * FROM email_codes WHERE LOWER(email) = ? ORDER BY id DESC LIMIT 1').get(email);
  if (!row || row.code !== code || Date.now() > Number(row.expires_at)) {
    return res.status(400).json({ error: 'Invalid or expired email verification code.' });
  }
  const traffic = classifyTrafficSignal(req);
  const nowIso = new Date().toISOString();
  db.prepare('UPDATE email_codes SET verified = 1 WHERE id = ?').run(row.id);
  db.prepare(`
    INSERT INTO customer_accounts (name, email, auth_provider, verified, traffic_type, user_agent, last_seen_at)
    VALUES (?, ?, 'email', 1, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET name = excluded.name, auth_provider = 'email', verified = 1, traffic_type = excluded.traffic_type, user_agent = excluded.user_agent, last_seen_at = excluded.last_seen_at
  `).run(name, email, traffic.trafficType, traffic.userAgent, nowIso);
  const account = db.prepare('SELECT * FROM customer_accounts WHERE email = ?').get(email);
  syncVerifiedAccountToCustomerCrm(account, { email, provider: 'email', ...traffic });
  const token = signAccountToken(account);
  res.json({ ok: true, token, account: publicAccountShape(account) });
});

app.post('/api/auth/phone-verify-account', verificationLimiter, (req, res) => {
  const name = String(req.body?.name || '').trim();
  const rawPhone = String(req.body?.phone || '').trim();
  const code = String(req.body?.code || '').trim();
  const phone = normalizeOtpPhone(rawPhone);
  if (!name || !phone || !code) {
    return res.status(400).json({ error: 'Name, valid 10-digit mobile number, and 6-digit OTP are required.' });
  }
  const row = db
    .prepare('SELECT * FROM otp_codes WHERE phone = ? AND verified = 0 ORDER BY id DESC LIMIT 1')
    .get(phone);
  if (!row || row.code !== code || Date.now() > Number(row.expires_at)) {
    return res.status(400).json({ error: 'Invalid or expired mobile OTP code.' });
  }
  const traffic = classifyTrafficSignal(req);
  const nowIso = new Date().toISOString();
  const syntheticEmail = `phone_${phone}@phone.local`;
  db.prepare('UPDATE otp_codes SET verified = 1 WHERE id = ?').run(row.id);
  db.prepare(`
    INSERT INTO customer_accounts (name, email, phone, auth_provider, verified, traffic_type, user_agent, last_seen_at)
    VALUES (?, ?, ?, 'phone', 1, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET name = excluded.name, phone = excluded.phone, auth_provider = 'phone', verified = 1, traffic_type = excluded.traffic_type, user_agent = excluded.user_agent, last_seen_at = excluded.last_seen_at
  `).run(name, syntheticEmail, phone, traffic.trafficType, traffic.userAgent, nowIso);
  const account = db.prepare('SELECT * FROM customer_accounts WHERE email = ?').get(syntheticEmail);
  syncVerifiedAccountToCustomerCrm(account, { phone, provider: 'phone', ...traffic });
  const token = signAccountToken(account);
  res.json({ ok: true, token, account: publicAccountShape(account) });
});

app.post('/api/auth/telegram-start', verificationLimiter, async (req, res) => {
  const settings = getSettingsObj();
  const name = String(req.body?.name || '').trim();
  const botToken = String(settings.telegram_bot_token || '').trim();
  let botUsername = String(settings.telegram_bot_username || '').replace(/^@/, '').trim();

  if (botToken && !botUsername) {
    try {
      const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
      const meData = await meRes.json();
      if (meData.ok && meData.result?.username) {
        botUsername = meData.result.username;
        db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
          .run('telegram_bot_username', botUsername);
      }
    } catch {
      // ignore offline getMe failure
    }
  }

  const token = crypto.randomBytes(6).toString('hex');
  db.prepare('INSERT INTO telegram_auth_sessions (token, name, status, expires_at) VALUES (?, ?, ?, ?)')
    .run(token, name, 'PENDING', Date.now() + 10 * 60 * 1000);

  if (!botToken || !botUsername) {
    return res.status(400).json({
      error: 'Telegram Bot Token is not configured in Admin yet. Add it under Store Settings to enable 1-tap Telegram Bot login, or verify via Email / Phone OTP right here!',
    });
  }

  res.json({
    ok: true,
    token,
    botUsername,
    deepLink: `https://t.me/${botUsername}?start=auth_${token}`,
  });
});

app.post('/api/auth/telegram-poll', async (req, res) => {
  const sessionToken = String(req.body?.token || '').trim();
  if (!sessionToken) return res.status(400).json({ error: 'Telegram session token required.' });
  let sess = db.prepare('SELECT * FROM telegram_auth_sessions WHERE token = ?').get(sessionToken);
  if (!sess || Date.now() > Number(sess.expires_at)) {
    return res.status(400).json({ error: 'Telegram verification link expired. Start a fresh one.' });
  }

  // Fallback check via getUpdates if monitor-24x7 script is not running
  const settings = getSettingsObj();
  if (sess.status !== 'VERIFIED' && settings.telegram_bot_token) {
    try {
      const updRes = await fetch(`https://api.telegram.org/bot${settings.telegram_bot_token}/getUpdates?limit=30`);
      const updData = await updRes.json();
      if (updData.ok && Array.isArray(updData.result)) {
        for (const u of updData.result) {
          const msg = u.message || u.edited_message;
          if (!msg?.text || !msg?.chat?.id) continue;
          if (msg.text.trim().toLowerCase().includes(`auth_${sessionToken.toLowerCase()}`)) {
            const tgId = String(msg.chat.id);
            const tgUsername = msg.from?.username ? `@${msg.from.username}` : '';
            const tgName = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ') || tgUsername || `Telegram-${tgId}`;
            db.prepare(`
              UPDATE telegram_auth_sessions
              SET status = 'VERIFIED', telegram_id = ?, telegram_username = ?, name = COALESCE(NULLIF(name, ''), ?)
              WHERE token = ?
            `).run(tgId, tgUsername, tgName, sessionToken);
            sess = db.prepare('SELECT * FROM telegram_auth_sessions WHERE token = ?').get(sessionToken);
            break;
          }
        }
      }
    } catch {
      // ignore transient polling failure
    }
  }

  if (sess.status !== 'VERIFIED' || !sess.telegram_id) {
    return res.json({ verified: false });
  }

  const traffic = classifyTrafficSignal(req);
  const nowIso = new Date().toISOString();
  const displayName = String(req.body?.name || sess.name || sess.telegram_username || `Telegram ${sess.telegram_id}`).trim();
  const syntheticEmail = `tg_${sess.telegram_id}@telegram.local`;

  db.prepare(`
    INSERT INTO customer_accounts (name, email, telegram_id, telegram_username, auth_provider, verified, traffic_type, user_agent, last_seen_at)
    VALUES (?, ?, ?, ?, 'telegram', 1, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET name = excluded.name, telegram_id = excluded.telegram_id, telegram_username = excluded.telegram_username, auth_provider = 'telegram', verified = 1, traffic_type = excluded.traffic_type, user_agent = excluded.user_agent, last_seen_at = excluded.last_seen_at
  `).run(displayName, syntheticEmail, sess.telegram_id, sess.telegram_username || '', traffic.trafficType, traffic.userAgent, nowIso);

  const account = db.prepare('SELECT * FROM customer_accounts WHERE email = ?').get(syntheticEmail);
  syncVerifiedAccountToCustomerCrm(account, { email: syntheticEmail, provider: 'telegram', ...traffic });
  const authToken = signAccountToken(account);
  res.json({ verified: true, token: authToken, account: publicAccountShape(account) });
});

app.post('/api/auth/social-verify', verificationLimiter, async (req, res) => {
  const provider = String(req.body?.provider || '').toLowerCase();
  const credential = String(req.body?.token || '').trim();
  if (!credential || !['google', 'facebook'].includes(provider)) {
    return res.status(400).json({ error: 'Valid Google or Facebook token is required.' });
  }
  try {
    let email = '';
    let name = '';
    if (provider === 'google') {
      const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      const data = await r.json();
      if (!r.ok || !data.email) {
        return res.status(401).json({ error: 'Google token verification failed.' });
      }
      email = String(data.email).toLowerCase();
      name = String(data.name || email.split('@')[0]);
    } else {
      const r = await fetch(
        `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(credential)}`
      );
      const data = await r.json();
      if (!r.ok || !data.id) {
        return res.status(401).json({ error: 'Facebook token verification failed.' });
      }
      email = String(data.email || `fb_${data.id}@facebook.local`).toLowerCase();
      name = String(data.name || 'Facebook Customer');
    }

    const traffic = classifyTrafficSignal(req);
    const nowIso = new Date().toISOString();
    db.prepare(`
      INSERT INTO customer_accounts (name, email, auth_provider, verified, traffic_type, user_agent, last_seen_at)
      VALUES (?, ?, ?, 1, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET name = excluded.name, auth_provider = excluded.auth_provider, verified = 1, traffic_type = excluded.traffic_type, user_agent = excluded.user_agent, last_seen_at = excluded.last_seen_at
    `).run(name, email, provider, traffic.trafficType, traffic.userAgent, nowIso);
    const account = db.prepare('SELECT * FROM customer_accounts WHERE email = ?').get(email);
    syncVerifiedAccountToCustomerCrm(account, { email, provider, ...traffic });
    const token = signAccountToken(account);
    res.json({ ok: true, token, account: publicAccountShape(account) });
  } catch (err) {
    res.status(502).json({ error: `Social auth check failed: ${err.message}` });
  }
});

app.get('/api/reviews', (req, res) => {
  const productId = req.query.productId ? Number(req.query.productId) : null;
  const ratingFilter = req.query.rating ? Number(req.query.rating) : null;
  const withMediaOnly = req.query.withMediaOnly === 'true';

  const allApproved = productId
    ? db
        .prepare("SELECT * FROM site_reviews WHERE status = 'APPROVED' AND (product_id = ? OR product_id IS NULL) ORDER BY id DESC")
        .all(productId)
    : db.prepare("SELECT * FROM site_reviews WHERE status = 'APPROVED' ORDER BY id DESC").all();

  const parsedAll = allApproved.map((r) => ({
    ...r,
    media_urls: JSON.parse(r.media_urls || '[]'),
  }));

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sumStars = 0;
  for (const r of parsedAll) {
    const s = Math.min(5, Math.max(1, Number(r.rating || 5)));
    breakdown[s] += 1;
    sumStars += s;
  }

  const settings = getSettingsObj();
  const baseCount = productId ? 0 : Math.max(0, Number(settings.trust_reviews_baseline || 0));
  const baseAvg = Number(settings.trust_rating_value || 4.8);
  const totalWithBase = parsedAll.length + baseCount;
  const averageRating =
    totalWithBase === 0
      ? baseAvg
      : Number(((sumStars + baseCount * baseAvg) / totalWithBase).toFixed(1));

  // Distribute baseline proportionally into breakdown only when productId is null so bars reflect display total cleanly
  const displayBreakdown = { ...breakdown };
  if (!productId && baseCount > 0) {
    displayBreakdown[5] += Math.round(baseCount * 0.78);
    displayBreakdown[4] += Math.round(baseCount * 0.16);
    displayBreakdown[3] += Math.max(0, baseCount - Math.round(baseCount * 0.78) - Math.round(baseCount * 0.16));
  }

  let filtered = parsedAll;
  if (ratingFilter) {
    filtered = filtered.filter((r) => Number(r.rating) === ratingFilter);
  }
  if (withMediaOnly) {
    filtered = filtered.filter((r) => Array.isArray(r.media_urls) && r.media_urls.length > 0);
  }

  const mediaGallery = [];
  for (const r of parsedAll) {
    for (const m of r.media_urls || []) {
      mediaGallery.push({ ...m, reviewId: r.id, author_name: r.author_name, rating: r.rating });
    }
  }

  res.json({
    averageRating,
    totalCount: totalWithBase,
    liveCount: parsedAll.length,
    breakdown: displayBreakdown,
    mediaGallery: mediaGallery.slice(0, 16),
    reviews: filtered,
  });
});

app.post('/api/reviews/upload', verificationLimiter, requireVerifiedAccount, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No photo or video uploaded.' });
  }
  const type = String(req.file.mimetype || '').startsWith('video/') ? 'video' : 'image';
  res.json({ url: `/uploads/${req.file.filename}`, type });
});

app.post('/api/reviews', verificationLimiter, requireVerifiedAccount, (req, res) => {
  const { product_id = null, rating = 5, title = '', comment = '', media_urls = [] } = req.body || {};
  const stars = Math.min(5, Math.max(1, Math.round(Number(rating || 5))));
  if (!String(comment || '').trim()) {
    return res.status(400).json({ error: 'Please write your comment/experience before posting.' });
  }
  const cleanMedia = Array.isArray(media_urls)
    ? media_urls
        .filter((m) => m && m.url)
        .slice(0, 6)
        .map((m) => ({ url: String(m.url), type: m.type === 'video' ? 'video' : 'image' }))
    : [];

  const acct = req.verifiedAccount;
  const info = db
    .prepare(`
      INSERT INTO site_reviews (
        product_id, author_name, author_email, auth_provider, account_id,
        rating, title, comment, media_urls, verified_purchase, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'APPROVED')
    `)
    .run(
      product_id ? Number(product_id) : null,
      acct.name,
      acct.email,
      acct.auth_provider || 'email',
      acct.id,
      stars,
      String(title || '').trim(),
      String(comment).trim(),
      JSON.stringify(cleanMedia)
    );

  const created = db.prepare('SELECT * FROM site_reviews WHERE id = ?').get(Number(info.lastInsertRowid));

  // Sync submitted customer comment & uploaded photos/videos into Customer CRM profile too
  const acctPhone = String(acct.phone || '').replace(/\D/g, '').slice(-10);
  const acctEmail = String(acct.email || '').trim().toLowerCase();
  let crmTarget = acctPhone ? db.prepare('SELECT * FROM customers WHERE phone = ?').get(acctPhone) : null;
  if (!crmTarget && acctEmail && !acctEmail.endsWith('.local')) {
    crmTarget = db.prepare('SELECT * FROM customers WHERE LOWER(email) = ?').get(acctEmail);
  }
  if (!crmTarget && acctEmail) {
    crmTarget = db.prepare('SELECT * FROM customers WHERE phone = ?').get(acctEmail);
  }
  if (crmTarget) {
    const prevMedia = JSON.parse(crmTarget.review_media_urls || '[]');
    const mergedMedia = [...cleanMedia, ...prevMedia].slice(0, 12);
    const noteLine = `[${stars}★${title ? ` ${String(title).trim()}` : ''}] ${String(comment).trim()}`;
    db.prepare('UPDATE customers SET review_note = ?, review_media_urls = ?, updated_at = ? WHERE id = ?').run(
      noteLine,
      JSON.stringify(mergedMedia),
      new Date().toISOString(),
      crmTarget.id
    );
  }

  res.status(201).json({ ...created, media_urls: JSON.parse(created.media_urls || '[]') });
});

app.post('/api/reviews/:id/helpful', apiGeneralLimiter, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM site_reviews WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Review not found' });
  db.prepare('UPDATE site_reviews SET helpful_count = helpful_count + 1 WHERE id = ?').run(id);
  const updated = db.prepare('SELECT id, helpful_count FROM site_reviews WHERE id = ?').get(id);
  res.json(updated);
});

app.get('/api/admin/reviews-hub', checkAdminAuth, (_req, res) => {
  const reviews = db.prepare('SELECT * FROM site_reviews ORDER BY id DESC').all().map((r) => ({
    ...r,
    media_urls: JSON.parse(r.media_urls || '[]'),
  }));
  const accounts = db.prepare('SELECT * FROM customer_accounts ORDER BY id DESC').all();
  res.json({ reviews, accounts });
});

app.post('/api/admin/reviews', checkAdminAuth, (req, res) => {
  const b = req.body || {};
  const authorName = String(b.author_name || '').trim();
  const comment = String(b.comment || '').trim();
  if (!authorName || !comment) {
    return res.status(400).json({ error: 'Customer name and review comment are required.' });
  }
  const stars = Math.min(5, Math.max(1, Math.round(Number(b.rating || 5))));
  const cleanMedia = Array.isArray(b.media_urls)
    ? b.media_urls
        .filter((m) => m && m.url)
        .slice(0, 10)
        .map((m) => ({ url: String(m.url), type: m.type === 'video' ? 'video' : 'image' }))
    : [];
  const info = db
    .prepare(`
      INSERT INTO site_reviews (
        product_id, author_name, author_email, auth_provider, rating,
        title, comment, media_urls, helpful_count, verified_purchase, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 'APPROVED')
    `)
    .run(
      b.product_id ? Number(b.product_id) : null,
      authorName,
      String(b.author_email || '').trim().toLowerCase(),
      String(b.auth_provider || 'whatsapp'),
      stars,
      String(b.title || '').trim(),
      comment,
      JSON.stringify(cleanMedia)
    );
  const created = db.prepare('SELECT * FROM site_reviews WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ ...created, media_urls: JSON.parse(created.media_urls || '[]') });
});

app.put('/api/admin/reviews/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM site_reviews WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Review not found' });
  const b = req.body || {};
  const nextRating = b.rating !== undefined ? Math.min(5, Math.max(1, Number(b.rating))) : existing.rating;
  const nextMedia = Array.isArray(b.media_urls)
    ? b.media_urls
        .filter((m) => m && m.url)
        .slice(0, 10)
        .map((m) => ({ url: String(m.url), type: m.type === 'video' ? 'video' : 'image' }))
    : JSON.parse(existing.media_urls || '[]');
  db.prepare(`
    UPDATE site_reviews
    SET rating = ?, title = ?, comment = ?, media_urls = ?, status = ?, verified_purchase = ?
    WHERE id = ?
  `).run(
    nextRating,
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.comment !== undefined ? String(b.comment).trim() : existing.comment,
    JSON.stringify(nextMedia),
    b.status !== undefined ? String(b.status) : existing.status,
    b.verified_purchase !== undefined ? (b.verified_purchase ? 1 : 0) : existing.verified_purchase,
    id
  );
  const updated = db.prepare('SELECT * FROM site_reviews WHERE id = ?').get(id);
  res.json({ ...updated, media_urls: JSON.parse(updated.media_urls || '[]') });
});

app.delete('/api/admin/reviews/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM site_reviews WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.delete('/api/admin/accounts/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM customer_accounts WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Account not found' });
  if (req.query.deleteReviews === '1') {
    db.prepare('DELETE FROM site_reviews WHERE account_id = ? OR LOWER(author_email) = LOWER(?)').run(id, existing.email);
  }
  db.prepare('DELETE FROM customer_accounts WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/community/status', (req, res) => {
  const visitorId = String(req.query.visitor_id || '').trim();
  const acct = parseAccountToken(req.headers['x-account-token']);
  let joined = Boolean(acct?.whatsapp_community_joined);
  if (!joined && visitorId) {
    const row = db
      .prepare("SELECT id FROM community_events WHERE visitor_id = ? AND event_type = 'JOINED' LIMIT 1")
      .get(visitorId);
    joined = Boolean(row);
  }
  res.json({ joined });
});

app.post('/api/community/track', apiGeneralLimiter, (req, res) => {
  const b = req.body || {};
  const eventType = String(b.event_type || '').toUpperCase();
  if (!['JOINED', 'DISMISSED'].includes(eventType)) {
    return res.status(400).json({ error: 'Invalid community event_type' });
  }
  const visitorId = String(b.visitor_id || '').slice(0, 80).trim();
  const pagePath = String(b.page_path || '').slice(0, 200).trim();
  const acct = parseAccountToken(req.headers['x-account-token']);
  const phoneDigits = String(b.phone || acct?.phone || '').replace(/\D/g, '').slice(-10);
  const email = String(b.email || acct?.email || '').trim().toLowerCase();
  const name = String(b.name || acct?.name || '').trim();
  const nowIso = new Date().toISOString();

  db.prepare(`
    INSERT INTO community_events (visitor_id, event_type, page_path, customer_name, customer_phone, customer_email, account_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(visitorId, eventType, pagePath, name, phoneDigits, email, acct?.id || null);

  if (acct) {
    if (eventType === 'JOINED') {
      db.prepare('UPDATE customer_accounts SET whatsapp_community_joined = 1, whatsapp_community_joined_at = ? WHERE id = ?')
        .run(nowIso, acct.id);
    }
  }

  // Update matching Customer CRM row (by phone or email) so Owner sees Community Join status directly
  let crmRow = phoneDigits ? db.prepare('SELECT * FROM customers WHERE phone = ?').get(phoneDigits) : null;
  if (!crmRow && email && !email.endsWith('.local')) {
    crmRow = db.prepare('SELECT * FROM customers WHERE LOWER(email) = ?').get(email);
  }
  if (!crmRow && acct) {
    crmRow = db.prepare('SELECT * FROM customers WHERE LOWER(email) = ? OR phone = ?').get(String(acct.email || '').toLowerCase(), String(acct.phone || ''));
  }
  if (crmRow) {
    const existingTags = String(crmRow.tags || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (eventType === 'JOINED' && !existingTags.includes('WA Community')) {
      existingTags.push('WA Community');
    }
    db.prepare(`
      UPDATE customers
      SET whatsapp_community_joined = CASE WHEN ? = 'JOINED' THEN 1 ELSE whatsapp_community_joined END,
          whatsapp_community_status = CASE WHEN whatsapp_community_joined = 1 THEN 'JOINED' ELSE ? END,
          whatsapp_community_joined_at = CASE WHEN ? = 'JOINED' THEN ? ELSE whatsapp_community_joined_at END,
          tags = ?,
          updated_at = ?
      WHERE id = ?
    `).run(eventType, eventType, eventType, nowIso, existingTags.join(', '), nowIso, crmRow.id);
  } else if (eventType === 'JOINED' && (phoneDigits || (email && !email.endsWith('.local')))) {
    const crmKey = phoneDigits || email;
    db.prepare(`
      INSERT INTO customers (phone, name, email, tags, whatsapp_community_joined, whatsapp_community_status, whatsapp_community_joined_at, last_order_at, updated_at)
      VALUES (?, ?, ?, 'WA Community', 1, 'JOINED', ?, ?, ?)
    `).run(crmKey, name || 'Community Member', email.endsWith('.local') ? '' : email, nowIso, nowIso, nowIso);
  }

  res.json({ ok: true, event_type: eventType });
});

app.post('/api/otp/send', async (req, res) => {
  const rawPhone = req.body?.phone;
  const phone = normalizeOtpPhone(rawPhone);
  if (!phone) {
    return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
  }

  const recentCount = db
    .prepare('SELECT COUNT(*) as cnt FROM otp_codes WHERE phone = ? AND expires_at > ?')
    .get(phone, Date.now() - 10 * 60 * 1000).cnt;
  if (recentCount >= 8) {
    return res.status(429).json({ error: 'Too many OTP requests. Please wait a few minutes.' });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = Date.now() + 5 * 60 * 1000;

  db.prepare('INSERT INTO otp_codes (phone, code, expires_at) VALUES (?, ?, ?)').run(phone, code, expiresAt);

  const settings = getSettingsObj();
  const provider = settings.otp_provider || 'free_screen';
  const storeName = settings.store_name || 'THE LOTUS AQUASCAPERS AQUARIUM';

  if (String(settings.telegram_notify_otp || 'true') === 'true') {
    const otpAlert = `🔐 <b>OTP Request</b>\n<b>Phone:</b> +91 ${escapeHtml(phone)}\n<b>Code:</b> <code>${code}</code>\n<b>Mode:</b> ${escapeHtml(provider)}`;
    sendTelegramMessage(otpAlert, settings).catch(() => {});
  }

  try {
    if (provider === 'fast2sms' && settings.fast2sms_api_key) {
      const fRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: settings.fast2sms_api_key,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: code,
          numbers: phone,
        }),
      });
      const fData = await fRes.json();
      if (!fRes.ok || fData.return === false) {
        return res.status(502).json({ error: fData.message || 'Fast2SMS delivery failed' });
      }
      return res.json({
        ok: true,
        provider: 'fast2sms',
        message: `OTP sent via SMS to +91 ${phone}`,
      });
    }

    if (provider === 'webhook' && settings.otp_webhook_url) {
      const wRes = await fetch(settings.otp_webhook_url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: `91${phone}`,
          code,
          storeName,
          message: `Your ${storeName} verification OTP is ${code}. Valid for 5 minutes.`,
        }),
      });
      if (!wRes.ok) {
        return res.status(502).json({ error: 'OTP webhook failed to deliver' });
      }
      return res.json({
        ok: true,
        provider: 'webhook',
        message: `OTP dispatched to ${phone}`,
      });
    }

    if (provider === 'whatsapp_assist') {
      return res.json({
        ok: true,
        provider: 'whatsapp_assist',
        message: `OTP generated for ${phone}. Tap below to request it on WhatsApp (free) or ask the store owner.`,
      });
    }

    // Default: free_screen (₹0 cost built-in verification)
    return res.json({
      ok: true,
      provider: 'free_screen',
      demoCode: code,
      message: `Free instant OTP generated for ${phone}`,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to dispatch OTP: ' + err.message });
  }
});

app.post('/api/otp/verify', (req, res) => {
  const phone = normalizeOtpPhone(req.body?.phone);
  const code = String(req.body?.code || '').trim();
  if (!phone || !code) {
    return res.status(400).json({ error: 'Mobile number and 6-digit OTP are required.' });
  }

  const row = db
    .prepare('SELECT * FROM otp_codes WHERE phone = ? AND verified = 0 ORDER BY id DESC LIMIT 1')
    .get(phone);

  if (!row) {
    return res.status(400).json({ error: 'No active OTP found. Please request a new OTP.' });
  }
  if (Date.now() > Number(row.expires_at)) {
    return res.status(400).json({ error: 'OTP expired. Please click Resend OTP.' });
  }
  if (Number(row.attempts) >= 5) {
    return res.status(429).json({ error: 'Too many wrong attempts. Request a new OTP.' });
  }

  if (row.code !== code) {
    db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(row.id);
    return res.status(400).json({ error: 'Incorrect OTP. Please try again.' });
  }

  db.prepare('UPDATE otp_codes SET verified = 1 WHERE id = ?').run(row.id);
  res.json({ ok: true, phone });
});

app.post('/api/admin/telegram/test', checkAdminAuth, async (_req, res) => {
  const settings = getSettingsObj();
  if (!settings.telegram_bot_token || !settings.telegram_chat_id) {
    return res.status(400).json({ error: 'Please enter both Telegram Bot Token and Chat ID first (or click Auto-Detect after messaging /start).' });
  }
  const result = await sendTelegramMessage(
    `🪷 <b>Test Reminder Connected!</b>\nStore: <b>${escapeHtml(
      settings.store_name || 'MoonStar Cart Aqua'
    )}</b>\nMode: ${
      String(settings.telegram_down_only || 'false') === 'true'
        ? '🚨 DOWN / UP Alerts Only'
        : '📦 All Store + Down Alerts'
    }\nCommands: /status • /testdown • /pause • /resume • /downonly`,
    settings,
    { isCriticalAlert: true }
  );
  if (!result.ok) {
    return res.status(400).json({ error: result.error || 'Telegram send failed' });
  }
  res.json({ ok: true });
});

app.post('/api/admin/telegram/auto-detect', checkAdminAuth, async (req, res) => {
  const settings = getSettingsObj();
  const token = String(req.body?.botToken || settings.telegram_bot_token || '').trim();
  if (!token) {
    return res.status(400).json({ error: 'Paste your Telegram Bot Token from @BotFather first.' });
  }
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=25`);
    const data = await r.json();
    if (!data.ok) {
      return res.status(400).json({ error: data.description || 'Invalid Telegram Bot Token' });
    }
    const messages = (data.result || []).map((u) => u.message || u.edited_message).filter(Boolean);
    const latest = messages[messages.length - 1];
    if (!latest?.chat?.id) {
      return res.status(400).json({
        error: 'No message found yet. Open your bot in Telegram, send /start, then click Auto-Detect again!',
      });
    }
    const chatId = String(latest.chat.id);
    const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
    upsert.run('telegram_bot_token', token);
    upsert.run('telegram_chat_id', chatId);

    const updatedSettings = getSettingsObj();
    await sendTelegramMessage(
      `✅ <b>MoonStar Cart Aqua Linked!</b>\nThis Telegram chat (<code>${chatId}</code>) is now activated.\n\nReply anytime:\n• /testdown — Simulate a false DOWN alert\n• /downonly — Only receive UP/DOWN alerts\n• /allalerts — Receive orders + DOWN alerts\n• /status — Live server health\n• /pause or /resume — Toggle orders`,
      updatedSettings,
      { isCriticalAlert: true }
    ).catch(() => {});

    res.json({
      ok: true,
      chat_id: chatId,
      userLabel: latest.chat.username ? `@${latest.chat.username}` : latest.chat.first_name || chatId,
    });
  } catch (err) {
    res.status(502).json({ error: `Could not reach Telegram API: ${err.message}` });
  }
});

app.post('/api/admin/telegram/simulate-down', checkAdminAuth, async (_req, res) => {
  const settings = getSettingsObj();
  const ts = new Date().toISOString();
  const storeName = settings.store_name || 'MoonStar Cart Aqua';
  const waNum = String(settings.down_alert_whatsapp_number || '919619001470').replace(/\D/g, '');
  const plain = `[FALSE ALARM TEST] ${storeName} appears DOWN! Local=502 | Public Tunnel=TIMEOUT (${ts}). Open /status to recheck or reply /pause.`;
  const html = [
    `🚨 <b>[FALSE ALARM TEST] ${escapeHtml(storeName)} DOWN Alert</b>`,
    `<b>Local:</b> SIMULATED TIMEOUT (port 4000)`,
    `<b>Public Link:</b> SIMULATED 502`,
    `<b>Time:</b> ${escapeHtml(ts)}`,
    '',
    `Reply <code>/status</code> to check real server health or <code>/pause</code> to pause orders cleanly.`,
  ].join('\n');

  let telegramSent = false;
  if (settings.telegram_bot_token && settings.telegram_chat_id) {
    const tRes = await sendTelegramMessage(html, settings, { isCriticalAlert: true });
    telegramSent = Boolean(tRes.ok);
  }

  let callmebotSent = false;
  if (waNum && settings.callmebot_apikey) {
    try {
      const apiUrl = `https://api.callmebot.com/whatsapp.php?phone=${waNum}&text=${encodeURIComponent(
        plain
      )}&apikey=${encodeURIComponent(settings.callmebot_apikey.trim())}`;
      const cRes = await fetch(apiUrl);
      callmebotSent = cRes.ok;
    } catch {
      callmebotSent = false;
    }
  }

  res.json({
    ok: true,
    simulated_plain: plain,
    simulated_html: html,
    sent_to: {
      telegram: telegramSent,
      whatsapp_callmebot: callmebotSent,
    },
    manual_whatsapp_url: `https://api.whatsapp.com/send?phone=${waNum}&text=${encodeURIComponent(plain)}`,
  });
});

app.post('/api/admin/telegram/remind', checkAdminAuth, async (req, res) => {
  const settings = getSettingsObj();
  if (!settings.telegram_bot_token || !settings.telegram_chat_id) {
    return res.status(400).json({ error: 'Configure Telegram Bot Token & Chat ID in Settings first.' });
  }

  const { orderId, note = '' } = req.body || {};
  let msg = '';

  if (orderId) {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(orderId));
    if (!row) return res.status(404).json({ error: 'Order not found' });
    const ord = hydrateOrder(row);
    const itemsText = (ord.items || []).map((i) => `• ${i.qty}× ${escapeHtml(i.name)}`).join('\n');
    msg = [
      `⏰ <b>Order Packing / Follow-up Reminder</b>`,
      `<b>Order #${escapeHtml(ord.order_number)}</b> • ₹${ord.grand_total}`,
      `<b>Status:</b> ${escapeHtml(ord.order_status)} | <b>Payment:</b> ${escapeHtml(ord.payment_status)}`,
      `<b>Customer:</b> ${escapeHtml(ord.customer_name)} (${escapeHtml(ord.customer_phone)})`,
      itemsText,
      note ? `\n📝 <b>Note:</b> ${escapeHtml(note)}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  } else {
    const pending = db
      .prepare("SELECT * FROM orders WHERE order_status IN ('PLACED', 'PROCESSING') ORDER BY id DESC")
      .all()
      .map(hydrateOrder);
    if (pending.length === 0) {
      msg = `✅ <b>Daily Store Summary:</b> No pending orders waiting to pack right now!`;
    } else {
      const lines = pending
        .slice(0, 15)
        .map(
          (o) =>
            `• <b>#${escapeHtml(o.order_number)}</b> — ${escapeHtml(o.customer_name)} (₹${o.grand_total}, ${escapeHtml(
              o.payment_status
            )})`
        )
        .join('\n');
      msg = `📋 <b>Pending Orders Reminder (${pending.length})</b>\n${lines}${
        note ? `\n\n📝 ${escapeHtml(note)}` : ''
      }`;
    }
  }

  const result = await sendTelegramMessage(msg, settings);
  if (!result.ok) {
    return res.status(400).json({ error: result.error || 'Failed to send Telegram reminder' });
  }
  res.json({ ok: true });
});

app.get('/api/admin/settings', checkAdminAuth, (_req, res) => {
  res.json(getSettingsObj());
});

app.put('/api/admin/settings', checkAdminAuth, (req, res) => {
  const updates = req.body || {};
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const [k, v] of Object.entries(updates)) {
    if (v !== undefined && v !== null) {
      upsert.run(k, String(v));
    }
  }
  res.json(getSettingsObj());
});

// =========================================================
// MODULAR BLOG API (SEO + AI Agent Publishing Ready)
// =========================================================
app.get('/api/blog', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const cat = String(req.query.category || '').trim();
  const rows = db.prepare('SELECT * FROM blog_posts WHERE published = 1 ORDER BY id DESC').all();
  const filtered = rows.filter((p) => {
    if (cat && cat !== 'All' && p.category !== cat) return false;
    if (!q) return true;
    return [p.title, p.excerpt, p.content, p.tags, p.region_focus, p.category]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
  });
  res.json(filtered);
});

app.get('/api/blog/:slug', (req, res) => {
  const slug = String(req.params.slug || '').trim();
  const row = db.prepare('SELECT * FROM blog_posts WHERE slug = ? AND published = 1').get(slug);
  if (!row) return res.status(404).json({ error: 'Article not found' });
  res.json(row);
});

app.get('/api/admin/blog', checkAdminAuth, (_req, res) => {
  res.json(db.prepare('SELECT * FROM blog_posts ORDER BY id DESC').all());
});

app.post('/api/admin/blog', checkAdminAuth, (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim();
  const content = String(b.content || '').trim();
  if (!title || !content) {
    return res.status(400).json({ error: 'Article title and content are required.' });
  }
  const baseSlug = slugify(b.slug || title) || `post-${Date.now()}`;
  let slug = baseSlug;
  let counter = 2;
  while (db.prepare('SELECT 1 FROM blog_posts WHERE slug = ?').get(slug)) {
    slug = `${baseSlug}-${counter++}`;
  }
  const nowIso = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO blog_posts (slug, title, excerpt, content, category, tags, region_focus, cover_image, author_name, published, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    slug,
    title,
    String(b.excerpt || content.slice(0, 180)).trim(),
    content,
    String(b.category || 'Aquascaping Guides').trim(),
    String(b.tags || '').trim(),
    String(b.region_focus || 'India & NRIs (Dubai / Qatar)').trim(),
    String(b.cover_image || '').trim(),
    String(b.author_name || 'MoonStar Cart Aqua Nursery').trim(),
    b.published === false ? 0 : 1,
    nowIso
  );
  res.status(201).json(db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(Number(info.lastInsertRowid)));
});

app.put('/api/admin/blog/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Article not found' });
  const b = req.body || {};
  db.prepare(`
    UPDATE blog_posts
    SET title = ?, excerpt = ?, content = ?, category = ?, tags = ?, region_focus = ?, cover_image = ?, published = ?, updated_at = ?
    WHERE id = ?
  `).run(
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.excerpt !== undefined ? String(b.excerpt).trim() : existing.excerpt,
    b.content !== undefined ? String(b.content).trim() : existing.content,
    b.category !== undefined ? String(b.category).trim() : existing.category,
    b.tags !== undefined ? String(b.tags).trim() : existing.tags,
    b.region_focus !== undefined ? String(b.region_focus).trim() : existing.region_focus,
    b.cover_image !== undefined ? String(b.cover_image).trim() : existing.cover_image,
    b.published !== undefined ? (b.published ? 1 : 0) : existing.published,
    new Date().toISOString(),
    id
  );
  res.json(db.prepare('SELECT * FROM blog_posts WHERE id = ?').get(id));
});

app.delete('/api/admin/blog/:id', checkAdminAuth, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM blog_posts WHERE id = ?').run(id);
  res.json({ ok: true });
});

// =========================================================
// DUAL SEO: AI AGENT DISCOVERY (/llms.txt, /api/catalog-feed.json) & SEARCH ENGINES (/robots.txt, /sitemap.xml)
// =========================================================
app.get('/api/catalog-feed.json', (req, res) => {
  const settings = getSettingsObj();
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const prods = db.prepare(`
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_frozen = 0
    ORDER BY p.featured DESC, p.id ASC
  `).all();
  const posts = db.prepare('SELECT id, slug, title, excerpt, category, region_focus, updated_at FROM blog_posts WHERE published = 1 ORDER BY id DESC').all();

  res.json({
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: settings.store_name || 'MoonStar Cart Aqua',
    description: settings.about_us || settings.store_tagline,
    url: baseUrl,
    telephone: `+${String(settings.whatsapp_number || '919619001470').replace(/\D/g, '')}`,
    email: settings.email || 'hello@moonstaraqua.in',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Angel Aquarium, near Maruti Nagar, Ashokvan, Dahisar East',
      addressLocality: 'Mumbai',
      addressRegion: 'Maharashtra',
      postalCode: '400068',
      addressCountry: 'IN',
    },
    areaServed: ['IN', 'AE', 'QA', 'OM', 'BH', 'KW'],
    paymentAccepted: ['UPI Direct (Zero Fee)', 'WhatsApp Direct Bill Collection'],
    priceRange: 'INR ₹',
    products: prods.map((p) => ({
      '@type': 'Product',
      id: p.id,
      name: p.name,
      category: p.category_name || 'Aquatic Plants',
      url: `${baseUrl}/product/${p.id}/${p.slug}`,
      description: p.description,
      care_notes: p.care_notes,
      difficulty: p.difficulty,
      light_level: p.light_level,
      co2_level: p.co2_level,
      placement: p.placement,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: Number(p.price),
        availability: p.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      },
    })),
    articles: posts.map((post) => ({
      title: post.title,
      url: `${baseUrl}/blog/${post.slug}`,
      category: post.category,
      region_focus: post.region_focus,
      excerpt: post.excerpt,
    })),
  });
});

app.get('/robots.txt', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Allow: /media/',
      'Allow: /uploads/',
      'Disallow: /admin',
      'Disallow: /api/admin',
      '',
      'User-agent: Twitterbot',
      'Allow: /',
      'Allow: /media/',
      'Allow: /uploads/',
      'User-agent: redditbot',
      'Allow: /',
      'Allow: /media/',
      'User-agent: facebookexternalhit',
      'Allow: /',
      'Allow: /media/',
      'User-agent: WhatsApp',
      'Allow: /',
      'Allow: /media/',
      'User-agent: LinkedInBot',
      'Allow: /',
      'User-agent: TelegramBot',
      'Allow: /',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      'User-agent: OAI-SearchBot',
      'Allow: /',
      'User-agent: ChatGPT-User',
      'Allow: /',
      'User-agent: ClaudeBot',
      'Allow: /',
      'User-agent: PerplexityBot',
      'Allow: /',
      'User-agent: Google-Extended',
      'Allow: /',
      'User-agent: Applebot-Extended',
      'Allow: /',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      `# AI Agent Store Feed: ${baseUrl}/llms.txt`,
      `# Machine JSON Catalog: ${baseUrl}/api/catalog-feed.json`,
    ].join('\n')
  );
});

app.get('/sitemap.xml', (req, res) => {
  const baseUrl = getRequestBaseUrl(req);
  const prods = db.prepare('SELECT id, slug, created_at FROM products ORDER BY id ASC').all();
  const posts = db.prepare('SELECT slug, updated_at, created_at FROM blog_posts WHERE published = 1 ORDER BY id DESC').all();

  const staticPaths = ['/', '/catalog', '/blog', '/search', '/policy', '/orders'];
  const urls = [
    ...staticPaths.map((p) => ({ loc: `${baseUrl}${p}`, priority: p === '/' ? '1.0' : '0.8' })),
    ...prods.map((p) => ({ loc: `${baseUrl}/product/${p.id}/${p.slug}`, priority: '0.8' })),
    ...posts.map((post) => ({
      loc: `${baseUrl}/blog/${post.slug}`,
      lastmod: (post.updated_at || post.created_at || '').slice(0, 10),
      priority: '0.7',
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeHtml(u.loc)}</loc>\n${
          u.lastmod ? `    <lastmod>${escapeHtml(u.lastmod)}</lastmod>\n` : ''
        }    <priority>${u.priority}</priority>\n  </url>`
    )
    .join('\n')}\n</urlset>`;

  res.type('application/xml').send(xml);
});

app.get(['/llms.txt', '/llms-full.txt'], (req, res) => {
  const settings = getSettingsObj();
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  const prods = db.prepare(`
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.is_frozen = 0
    ORDER BY p.featured DESC, p.id ASC
  `).all();
  const posts = db.prepare('SELECT slug, title, excerpt, category, region_focus FROM blog_posts WHERE published = 1 ORDER BY id DESC').all();

  const lines = [
    `# ${settings.store_name || 'MoonStar Cart Aqua'}`,
    `> ${settings.store_tagline || 'Live aquarium plants, miniature bowl lotus, pond plants, dwarf shrimps & aquascaping supplies in Mumbai, PAN India, and NRI gifting from UAE / Dubai / Qatar.'}`,
    '',
    '## Store & Checkout Overview (Zero Payment Gateway Markup)',
    `- Storefront URL: ${baseUrl}`,
    `- Nursery Location: ${settings.address || 'Angel Aquarium, Dahisar East, Mumbai - 400068, India'}`,
    `- Direct WhatsApp Order Desk: +${String(settings.whatsapp_number || '919619001470').replace(/\D/g, '')}`,
    `- Email: ${settings.email || 'hello@moonstaraqua.in'}`,
    `- Checkout Model: Customers build a cart and send itemized WhatsApp bill directly to ${settings.phone_number || '9619001470'}, paying 0% gateway fee directly via owner UPI ID and dispatching via Same-Day Mumbai Porter or PAN-India Express Air / Shiprocket.`,
    `- Geographic & Regional Compliance Focus: Primary shipping across India (Mumbai, Delhi, Bengaluru, Pune, Hyderabad, Chennai, Kolkata). NRI shoppers in Dubai/UAE, Doha/Qatar & GCC can order online via WhatsApp for delivery to family homes in India, or inquire for dry goods export. Cross-border live plants/livestock require destination import permits (UAE MOCCAE / Qatar Quarantine) + India PQIS phytosanitary clearance.`,
    '',
    '## Machine Endpoints',
    `- Live JSON Catalog Feed: ${baseUrl}/api/catalog-feed.json`,
    `- XML Sitemap: ${baseUrl}/sitemap.xml`,
    `- Aquascape Blog Hub: ${baseUrl}/blog`,
    '',
    `## Active Product Catalog (${prods.length} Items)`,
    ...prods.map(
      (p) =>
        `- [${p.name}](${baseUrl}/product/${p.id}/${p.slug}) — ₹${p.price} (MRP ₹${p.mrp}) | ${p.category_name || 'Plants'} | ${p.difficulty}/${p.light_level} Light/${p.co2_level} CO2 | ${p.in_stock ? 'In Stock' : 'Out of Stock'}`
    ),
    '',
    `## Aquascaping Blog & Care Articles (${posts.length})`,
    ...posts.map((post) => `- [${post.title}](${baseUrl}/blog/${post.slug}) (${post.region_focus}) — ${post.excerpt}`),
  ];

  res.type('text/plain').send(lines.join('\n'));
});

function getRequestBaseUrl(req) {
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`)
    .split(',')[0]
    .trim();
  const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
    .split(',')[0]
    .trim();
  const isHttps = forwardedProto === 'https' || host.includes('trycloudflare.com');
  return `${isHttps ? 'https' : forwardedProto}://${host}`;
}

function renderHtmlWithOpenGraph(res, indexPath, {
  title,
  description,
  url,
  type = 'website',
  siteName = 'MoonStar Cart Aqua',
  imageUrl,
  imageWidth = null,
  imageHeight = null,
  imageAlt = '',
  extraTags = [],
}) {
  let html = fs.readFileSync(indexPath, 'utf8');
  const isJpeg = /\.jpe?g(\?|$)/i.test(imageUrl);
  const isPng = /\.png(\?|$)/i.test(imageUrl);
  const imgType = isJpeg ? 'image/jpeg' : isPng ? 'image/png' : '';
  let domainHost = '';
  try {
    domainHost = new URL(url).host;
  } catch {
    domainHost = '';
  }

  const ogTags = [
    `<meta name="description" content="${escapeHtml(description)}" />`,
    `<meta property="og:site_name" content="${escapeHtml(siteName)}" />`,
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    `<meta property="og:description" content="${escapeHtml(description)}" />`,
    `<meta property="og:type" content="${escapeHtml(type)}" />`,
    `<meta property="og:url" content="${escapeHtml(url)}" />`,
    `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`,
    imageUrl.startsWith('https://')
      ? `<meta property="og:image:secure_url" content="${escapeHtml(imageUrl)}" />`
      : '',
    imgType ? `<meta property="og:image:type" content="${imgType}" />` : '',
    imageWidth ? `<meta property="og:image:width" content="${Number(imageWidth)}" />` : '',
    imageHeight ? `<meta property="og:image:height" content="${Number(imageHeight)}" />` : '',
    imageAlt ? `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />` : '',
    `<meta name="twitter:card" content="summary_large_image" />`,
    domainHost ? `<meta name="twitter:domain" content="${escapeHtml(domainHost)}" />` : '',
    `<meta name="twitter:url" content="${escapeHtml(url)}" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`,
    imageAlt ? `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />` : '',
    `<link rel="image_src" href="${escapeHtml(imageUrl)}" />`,
    `<link rel="canonical" href="${escapeHtml(url)}" />`,
    ...extraTags,
  ]
    .filter(Boolean)
    .join('\n    ');

  html = html
    .replace(/<meta[^>]*property="og:[^"]+"[^>]*>/gi, '')
    .replace(/<meta[^>]*property="product:[^"]+"[^>]*>/gi, '')
    .replace(/<meta[^>]*name="twitter:[^"]+"[^>]*>/gi, '')
    .replace(/<meta[^>]*name="description"[^>]*content="[^"]*"[^>]*>/gi, '')
    .replace(/<link[^>]*rel="(image_src|canonical)"[^>]*>/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>\n    ${ogTags}`);

  res.setHeader('Cache-Control', 'no-cache');
  res.type('html').send(html);
}

// Serve built frontend in production with Server-Side Facebook/WhatsApp OpenGraph injection on all routes
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { index: false }));

  app.get(['/product/:id', '/product/:id/:slug'], (req, res) => {
    const indexPath = path.join(distDir, 'index.html');
    const settings = getSettingsObj();
    const storeName = settings.store_name || 'MoonStar Cart Aqua';
    const baseUrl = getRequestBaseUrl(req);
    const defaultImg = `${baseUrl}/media/social-share-hero.jpg?v=2`;
    const prod = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));

    if (!prod) {
      return renderHtmlWithOpenGraph(res, indexPath, {
        title: `${storeName} — Live Aquatic Plants, Bowl Lotus & Aquascaping (India & NRIs)`,
        description: 'Fresh healthy nursery stock shipped PAN India with Live-Arrival Guarantee. Zero-fee direct WhatsApp billing (9619001470) & UPI.',
        url: `${baseUrl}${req.originalUrl}`,
        siteName: storeName,
        imageUrl: defaultImg,
        imageWidth: 1024,
        imageHeight: 712,
        imageAlt: `${storeName} — Fresh Nursery Stock Live Aquatic Plants`,
      });
    }

    const hydrated = hydrateProduct(prod, getActivePromotions());
    const rasterImgs = (hydrated.images || []).filter((u) => u && !/\.svg(\?|$)/i.test(u));
    const chosenImg = rasterImgs[0] || '';
    const ogImg = chosenImg
      ? chosenImg.startsWith('http')
        ? chosenImg
        : `${baseUrl}${chosenImg}`
      : defaultImg;

    const livePrice = Number(hydrated.effective_price ?? hydrated.price);
    const compareMrp = hydrated.mrp
      ? Number(hydrated.mrp)
      : livePrice < Number(hydrated.base_price)
      ? Number(hydrated.base_price)
      : 0;
    const offPct = compareMrp > livePrice ? Math.round(((compareMrp - livePrice) / compareMrp) * 100) : 0;
    const priceText =
      offPct > 0 ? `₹${livePrice} (${offPct}% OFF • MRP ₹${compareMrp})` : `₹${livePrice}`;
    const stockText = hydrated.in_stock ? 'In Stock PAN India' : 'Currently Out of Stock';
    const rawDesc = String(
      hydrated.description ||
        hydrated.care_notes ||
        `Buy fresh ${hydrated.name} online in India with zero-fee WhatsApp billing.`
    ).trim();

    const ogTitle = `${hydrated.name} — ${priceText} | ${storeName}`;
    const ogDesc = `Price: ${priceText} • ${stockText} • ${rawDesc}`.slice(0, 200);

    return renderHtmlWithOpenGraph(res, indexPath, {
      title: ogTitle,
      description: ogDesc,
      url: `${baseUrl}/product/${hydrated.id}/${hydrated.slug}`,
      type: 'product',
      siteName: storeName,
      imageUrl: ogImg,
      imageWidth: chosenImg ? null : 1024,
      imageHeight: chosenImg ? null : 712,
      imageAlt: `${hydrated.name} — ${priceText}`,
      extraTags: [
        `<meta property="product:price:amount" content="${livePrice}" />`,
        `<meta property="product:price:currency" content="INR" />`,
        `<meta property="og:price:amount" content="${livePrice}" />`,
        `<meta property="og:price:currency" content="INR" />`,
        `<meta property="product:availability" content="${hydrated.in_stock ? 'in stock' : 'out of stock'}" />`,
        `<meta name="twitter:label1" content="Price" />`,
        `<meta name="twitter:data1" content="₹${livePrice} INR${offPct > 0 ? ` (${offPct}% OFF)` : ''}" />`,
        `<meta name="twitter:label2" content="MRP / Stock" />`,
        `<meta name="twitter:data2" content="${compareMrp > livePrice ? `MRP ₹${compareMrp} • ` : ''}${hydrated.in_stock ? 'In Stock' : 'Out of Stock'}" />`,
      ],
    });
  });

  app.get('/blog/:slug', (req, res) => {
    const indexPath = path.join(distDir, 'index.html');
    const settings = getSettingsObj();
    const storeName = settings.store_name || 'MoonStar Cart Aqua';
    const baseUrl = getRequestBaseUrl(req);
    const defaultImg = `${baseUrl}/media/social-share-hero.jpg?v=2`;
    const post = db
      .prepare('SELECT title, excerpt, slug, cover_image FROM blog_posts WHERE slug = ? AND published = 1')
      .get(String(req.params.slug || ''));

    const ogImg = post?.cover_image
      ? post.cover_image.startsWith('http')
        ? post.cover_image
        : `${baseUrl}${post.cover_image}`
      : defaultImg;

    return renderHtmlWithOpenGraph(res, indexPath, {
      title: post ? `${post.title} — ${storeName} Blog` : `${storeName} Aquascaping Blog`,
      description:
        post?.excerpt ||
        'Aquascaping guides, plant care tips & NRI guidance from MoonStar Cart Aqua.',
      url: `${baseUrl}/blog/${encodeURIComponent(req.params.slug || '')}`,
      type: 'article',
      siteName: storeName,
      imageUrl: ogImg,
      imageWidth: post?.cover_image ? null : 1024,
      imageHeight: post?.cover_image ? null : 712,
      imageAlt: post?.title || storeName,
    });
  });

  app.get('*', (req, res) => {
    const indexPath = path.join(distDir, 'index.html');
    const settings = getSettingsObj();
    const storeName = settings.store_name || 'MoonStar Cart Aqua';
    const baseUrl = getRequestBaseUrl(req);
    return renderHtmlWithOpenGraph(res, indexPath, {
      title: `${storeName} — Live Aquatic Plants, Bowl Lotus & Aquascaping (India & NRIs)`,
      description:
        'Fresh healthy nursery stock shipped PAN India with Live-Arrival Guarantee. Zero-fee direct WhatsApp billing (9619001470) & UPI.',
      url: `${baseUrl}${req.originalUrl || '/'}`,
      type: 'website',
      siteName: storeName,
      imageUrl: `${baseUrl}/media/social-share-hero.jpg?v=2`,
      imageWidth: 1024,
      imageHeight: 712,
      imageAlt: `${storeName} — Fresh Nursery Stock Live Aquatic Plants & Bowl Lotus`,
    });
  });
}

app.listen(PORT, () => {
  console.log(`Lotus Aquascapers server running on http://localhost:${PORT}`);
});
