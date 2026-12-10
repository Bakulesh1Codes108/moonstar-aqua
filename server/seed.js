import { db } from './db.js';

function slugify(str) {
  return String(str)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function ensureSeedData() {
  const defaultSettings = {
    store_name: 'MoonStar Cart Aqua',
    store_tagline:
      'Live aquarium plants, bowl lotus, pond lilies & aquascaping essentials — grown fresh & shipped PAN India with Live-Arrival Guarantee!',
    whatsapp_number: '919619001470',
    phone_number: '9619001470',
    email: 'hello@moonstaraqua.in',
    address: 'Angel Aquarium, near Maruti Nagar, Ashokvan, Dahisar East, Mumbai - 400068',
    about_us:
      'MoonStar Cart Aqua specializes in healthy, nursery-grown aquatic plants, blooming bowl lotus, shrimp habitats, botanicals, and plant nutrition. Every live plant is moisture-locked and insulated for safe PAN India delivery.',
    upi_id: 'moonstaraqua@upi',
    upi_name: 'MoonStar Cart Aqua',
    delivery_charge: '190',
    free_delivery_above: '999',
    cod_enabled: 'false',
    admin_pin: 'lotus123',
    hero_image: '/media/aquascape-poster.jpg',
    otp_required_checkout: 'false',
    otp_provider: 'free_screen',
    fast2sms_api_key: '',
    otp_webhook_url: '',
    telegram_bot_token: '',
    telegram_chat_id: '',
    telegram_down_only: 'false',
    telegram_notify_orders: 'true',
    telegram_notify_utr: 'true',
    telegram_notify_otp: 'true',
    require_human_wa_before_qr: 'true',
    upi_split_threshold: '2000',
    upi_split_part_max: '1999',
    top_promo_header_text: '',
    store_paused: 'false',
    pause_banner_text:
      'Orders are paused until further notice while we upgrade our nursery & packing. You can still fill your cart & submit details — we will message you first on WhatsApp when we reopen!',
    free_gift_threshold: '600',
    free_gift_name: 'Free Live Aquatic Plant Cutting',
    vip_bonus_threshold: '1500',
    vip_bonus_name: 'Priority Insulated Packing + Bonus Floater',
    gift_wrap_fee: '99',
    email_discount_enabled: 'true',
    email_discount_percent: '5',
    email_provider: 'free_screen',
    brevo_api_key: '',
    resend_api_key: '',
    email_sender_from: 'hello@moonstaraqua.in',
    down_alert_whatsapp_number: '919619001470',
    callmebot_apikey: '',
    checkout_live_terms_title: 'Live Fishes, Shrimps, Snails & Aquatic Plants — Terms & Conditions',
    checkout_live_terms_text:
      '1. Unboxing Proof Window: Record 1 continuous unedited unboxing video from opening the sealed outer shipping label and share promptly on WhatsApp (9619001470) upon delivery.\n' +
      '2. Temperature Float & Drip Acclimation: All live fish, dwarf shrimps & snails require slow drip acclimation and dechlorinated cycled tank water. Claims do not cover post-release losses, incompatible tankmates, or uncycled water parameters.\n' +
      '3. Dispatch & Transit Cover: Live fauna ships Mon–Wed via Air/Porter to avoid Sunday courier delays. Verified DOA losses qualify for store credit/replacement of the lost livestock value (excluding courier charges).\n' +
      '4. Natural Variance & Prepaid Terms: Natural shade/size variations occur in live flora & fauna. Orders cannot be cancelled once packed.',
    dpdp_grievance_text:
      'Under India DPDPA 2023, MoonStar Cart Aqua collects your Name, Mobile Number, Email & Delivery Address solely to fulfill your order, issue live WhatsApp updates & preserve order history. Zero third-party data selling. Contact Data Officer: 9619001470 / hello@moonstaraqua.in (Angel Aquarium, Ashokvan, Dahisar East, Mumbai - 400068).',
    mini_blog_title: '🌿 Nursery Care Journal & Aquascaper Notes (Tap to Read)',
    mini_blog_content:
      'Welcome to the Angel Aquarium & MoonStar Cart Aqua Nursery Journal!\n\n' +
      'Every aquatic plant, lotus tuber, shrimp & ornamental species leaves our Dahisar East nursery conditioned for Indian tap water & warm tropical temperatures. Rinse freshly delivered stems in dechlorinated aquarium water, trim older roots lightly, and let new submerged growth establish over 7–10 days.\n\n' +
      'Need custom plant suggestions for your tank dimensions or lighting? Tap our floating WhatsApp concierge or message 9619001470 directly!',
    trust_plants_count: '10,000+ Plants',
    trust_rating_value: '4.8',
    trust_reviews_baseline: '142',
    google_client_id: '',
    facebook_app_id: '',
    telegram_bot_username: '',
    external_blog_url: 'https://bakulesh1codes108.github.io/Blogina/',
    seo_regions: 'India (Mumbai, Delhi, Bengaluru, Hyderabad, Pune, Chennai, Kolkata), UAE (Dubai, Abu Dhabi, Sharjah), Qatar (Doha), GCC NRIs',
    whatsapp_community_url: 'https://chat.whatsapp.com/GlpPCduoRi2G6O0Gr8ghzl',
    dpdp_webhook_url: '',
    promo_popup_enabled: 'true',
    promo_popup_type: 'flash',
    promo_popup_badge: '⚡ FLASH DISCOUNT • LIMITED TIME',
    promo_popup_title: 'Flash Nursery Sale — Extra 10% OFF Best Sellers!',
    promo_popup_subtitle:
      'Auto-applied in cart • Fresh healthy stock shipped PAN India with Live-Arrival Guarantee.',
    promo_popup_offer_code: 'AUTO 10% OFF',
    promo_popup_delay_seconds: '180',
    promo_popup_cooldown_minutes: '15',
    promo_popup_cta_label: 'Shop Flash Sale →',
    promo_popup_cta_link: '/#catalog-start',
    promo_popup_start_at: '',
    promo_popup_end_at: '',
  };

  const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Upgrade earlier demo defaults to MoonStar Cart Aqua, 919619001470, hello@moonstaraqua.in, and clean Guarantees
  db.prepare("UPDATE settings SET value = 'MoonStar Cart Aqua' WHERE key = 'store_name' AND value IN ('THE LOTUS AQUASCAPERS AQUARIUM', 'MOONSTAR AQUA')").run();
  db.prepare("UPDATE settings SET value = '919619001470' WHERE key = 'whatsapp_number' AND value = '918921536048'").run();
  db.prepare("UPDATE settings SET value = '9619001470' WHERE key = 'phone_number' AND value = '8921536048'").run();
  db.prepare("UPDATE settings SET value = 'hello@moonstaraqua.in' WHERE key = 'email' AND value LIKE '%lotusaquascapers%'").run();
  db.prepare("UPDATE settings SET value = 'moonstaraqua@upi' WHERE key = 'upi_id' AND value = 'lotusaquascapers@upi'").run();
  db.prepare("UPDATE settings SET value = 'MoonStar Cart Aqua' WHERE key = 'upi_name' AND value IN ('The Lotus Aquascapers Aquarium', 'Moonstar Aqua')").run();
  db.prepare("UPDATE settings SET value = 'MoonStar Cart Aqua specializes in healthy, nursery-grown aquatic plants, blooming bowl lotus, shrimp habitats, botanicals, and plant nutrition. Every live plant is moisture-locked and insulated for safe PAN India delivery.' WHERE key = 'about_us' AND (value LIKE '%Lotus Aquascapers%' OR value LIKE 'Moonstar Aqua specializes%')").run();
  db.prepare("UPDATE settings SET value = ? WHERE key = 'checkout_live_terms_text' AND value LIKE '%within 12 hours%'").run(defaultSettings.checkout_live_terms_text);
  db.prepare("UPDATE settings SET value = 'https://bakulesh1codes108.github.io/Blogina/' WHERE key = 'external_blog_url' AND (value IS NULL OR value = '')").run();

  // Backfill customer CRM profiles from existing orders on initial upgrade
  const existingCustCount = db.prepare('SELECT COUNT(*) as cnt FROM customers').get().cnt;
  const crmSeedOrders = existingCustCount === 0 ? db.prepare('SELECT * FROM orders ORDER BY id ASC').all() : [];
  for (const ord of crmSeedOrders) {
    const digits = String(ord.customer_phone || '').replace(/\D/g, '');
    const key = digits.length >= 10 ? digits.slice(-10) : String(ord.customer_phone || '').trim();
    if (!key) continue;
    const found = db.prepare('SELECT id FROM customers WHERE phone = ?').get(key);
    if (!found) {
      db.prepare(`
        INSERT INTO customers (phone, name, email, address_line, city, state, pincode, total_orders, total_spent, last_order_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
      `).run(
        key,
        ord.customer_name || 'Customer',
        ord.customer_email || '',
        ord.address_line || '',
        ord.city || '',
        ord.state || '',
        ord.pincode || '',
        Number(ord.grand_total || 0),
        ord.created_at || new Date().toISOString()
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
            last_order_at = ?
        WHERE id = ?
      `).run(
        ord.customer_name,
        ord.customer_email,
        ord.address_line,
        ord.city,
        ord.state,
        ord.pincode,
        Number(ord.grand_total || 0),
        ord.created_at || new Date().toISOString(),
        found.id
      );
    }
  }
  db.prepare("UPDATE settings SET value = 'false' WHERE key = 'cod_enabled'").run();
  db.prepare("UPDATE settings SET value = 'false' WHERE key = 'otp_required_checkout'").run();
  db.prepare(
    "UPDATE settings SET value = 'Angel Aquarium, near Maruti Nagar, Ashokvan, Dahisar East, Mumbai - 400068' WHERE key = 'address' AND (value LIKE 'Moonstar Aqua Nursery%' OR value LIKE '%Kochi%' OR value LIKE '%Lotus Aquascapers%' OR value = 'Mumbai, Maharashtra 400001')"
  ).run();

  const catCount = db.prepare('SELECT COUNT(*) as cnt FROM categories').get().cnt;
  if (catCount === 0) {
    const categories = [
      { name: 'Bowl Lotus', emoji: '🪷', sort: 1 },
      { name: 'Outdoor Water Plants', emoji: '🌿', sort: 2 },
      { name: '10 Aquarium Plants (Combo Offer)', emoji: '🎁', sort: 3 },
      { name: 'Floating Plants', emoji: '🍃', sort: 4 },
      { name: 'Stem Plants', emoji: '🌱', sort: 5 },
      { name: 'Rooted Stem Plants', emoji: '🪴', sort: 6 },
      { name: 'Potted Aquarium Plants', emoji: '🏺', sort: 7 },
      { name: 'Amazon Sword', emoji: '⚔️', sort: 8 },
      { name: 'Shrimp Dome & Caves', emoji: '🦐', sort: 9 },
      { name: 'Almond Leaves', emoji: '🍂', sort: 10 },
      { name: 'Plant Growth Liquid Fertilizer', emoji: '💧', sort: 11 },
      { name: 'Fish Food', emoji: '🐟', sort: 12 },
    ];

    const insertCat = db.prepare('INSERT INTO categories (name, slug, emoji, sort_order) VALUES (?, ?, ?, ?)');
    const catMap = {};
    for (const c of categories) {
      const info = insertCat.run(c.name, slugify(c.name), c.emoji, c.sort);
      catMap[c.name] = Number(info.lastInsertRowid);
    }

    const products = [
      {
        name: 'Water Primrose',
        category: 'Outdoor Water Plants',
        price: 50,
        mrp: 99,
        in_stock: 1,
        stock_qty: 40,
        description: 'Fast-growing pond & tub plant with cheerful bright yellow blossoms and lush green foliage.',
        care_notes: 'Full to partial sunlight • Pond, tub, or bog setup • Hardy tropical grower',
        featured: 1,
      },
      {
        name: 'Water Snowflakes White',
        category: 'Outdoor Water Plants',
        price: 50,
        mrp: 100,
        in_stock: 1,
        stock_qty: 35,
        description: 'Delicate fringed white star-shaped flowers floating gently above heart-shaped lily pads.',
        care_notes: 'Bright sunlight • Ideal for patio lotus bowls & garden ponds • Blooms continuously',
        featured: 1,
      },
      {
        name: 'Water Snowflake (Nymphoides hydrophylla)',
        category: 'Outdoor Water Plants',
        price: 50,
        mrp: 110,
        in_stock: 1,
        stock_qty: 30,
        description: 'Authentic Nymphoides hydrophylla floating-leaf aquatic plant. Easy to grow in lotus bowls and outdoor ponds.',
        care_notes: 'Moderate to high light • Clay/garden soil base • Safe for guppies & ricefish',
        featured: 1,
      },
      {
        name: 'Pink Miniature Bowl Lotus Tuber (Pre-Sprouted)',
        category: 'Bowl Lotus',
        price: 299,
        mrp: 599,
        in_stock: 1,
        stock_qty: 18,
        description: 'Compact double-petal pink bowl lotus tuber ready for 12–16 inch balcony tubs. Includes planting guide.',
        care_notes: '5–6 hours direct sunlight • Heavy clay soil • No drainage holes needed',
        featured: 1,
      },
      {
        name: '10 Aquarium Plants Combo Offer (Beginner Pack)',
        category: '10 Aquarium Plants (Combo Offer)',
        price: 599,
        mrp: 999,
        in_stock: 1,
        stock_qty: 22,
        description: '10 distinct lush aquarium plant varieties (foreground, midground & background stems) — no CO2 required!',
        care_notes: 'Low to medium light • Great for newly cycled planted tanks • Shrimp safe',
        featured: 1,
      },
      {
        name: 'Amazon Sword (Echinodorus Bleheri) — Potted',
        category: 'Amazon Sword',
        price: 149,
        mrp: 249,
        in_stock: 1,
        stock_qty: 25,
        description: 'Classic centerpiece rosette plant with broad emerald leaves. Grown submerged in nutrient-rich substrate.',
        care_notes: 'Low-medium light • Root tabs recommended • Ideal midground/background centerpiece',
        featured: 1,
      },
      {
        name: 'Red Root Floater (Phyllanthus fluitans) Portion',
        category: 'Floating Plants',
        price: 99,
        mrp: 179,
        in_stock: 1,
        stock_qty: 28,
        description: 'Vibrant floating plant that develops crimson undersides and tiny white flowers under bright aquarium lighting.',
        care_notes: 'Low surface flow • Absorbs excess nitrates naturally • Betta & shrimp favorite',
        featured: 0,
      },
      {
        name: 'Rotala Rotundifolia Blood Red (10 Stems)',
        category: 'Stem Plants',
        price: 120,
        mrp: 200,
        in_stock: 1,
        stock_qty: 32,
        description: 'Dense bushy stem plant shifting from olive-green to deep ruby pink under strong LED lighting.',
        care_notes: 'Medium-high light • Trim regularly to encourage bushy side shoots',
        featured: 0,
      },
      {
        name: 'Cryptocoryne Wendtii Brown (Rooted Plant)',
        category: 'Rooted Stem Plants',
        price: 110,
        mrp: 180,
        in_stock: 1,
        stock_qty: 20,
        description: 'Hardy rippled bronze-green rooted plant perfect for low-tech aquascapes and driftwood crevices.',
        care_notes: 'Low light tolerant • Minimal maintenance • Shrimp safe',
        featured: 0,
      },
      {
        name: 'Anubias Nana Petite in Terracotta Pot',
        category: 'Potted Aquarium Plants',
        price: 240,
        mrp: 350,
        in_stock: 1,
        stock_qty: 15,
        description: 'Slow-growing miniature epiphyte pre-rooted in an aquarium-safe mini pot. Virtually indestructible.',
        care_notes: 'Low light • Keep rhizome above substrate • Ideal for nano tanks',
        featured: 0,
      },
      {
        name: 'Natural Clay Shrimp Hiding Dome',
        category: 'Shrimp Dome & Caves',
        price: 140,
        mrp: 220,
        in_stock: 1,
        stock_qty: 30,
        description: 'Handcrafted fired terracotta shelter for dwarf shrimp, kuhli loaches, and bottom dwellers.',
        care_notes: '100% inert clay • Can be wrapped with Java Moss • Smooth rounded entries',
        featured: 0,
      },
      {
        name: 'Indian Almond Leaves (Catappa) — 10 Large Leaves',
        category: 'Almond Leaves',
        price: 90,
        mrp: 150,
        in_stock: 1,
        stock_qty: 50,
        description: 'Sun-dried Kerala Catappa leaves releasing beneficial natural tannins for bettas, discus, and shrimp.',
        care_notes: 'Rinse before use • Use 1 leaf per 25–40 liters • Reduces stress & mimics blackwater',
        featured: 0,
      },
      {
        name: 'Lotus Macro & Micro Plant Growth Liquid (250ml)',
        category: 'Plant Growth Liquid Fertilizer',
        price: 220,
        mrp: 349,
        in_stock: 1,
        stock_qty: 40,
        description: 'All-in-one aquatic plant fertilizer balanced with potassium, chelated iron, and trace minerals. Safe for shrimp.',
        care_notes: 'Dose 2ml per 40L twice weekly • Copper-safe formula for invertebrates',
        featured: 0,
      },
      {
        name: 'Spirulina & Insect Protein Micro Pellets (50g)',
        category: 'Fish Food',
        price: 130,
        mrp: 199,
        in_stock: 0,
        stock_qty: 0,
        description: 'Slow-sinking micro granules enhancing natural coloration in tetras, rasboras, guppies, and dwarf shrimp.',
        care_notes: 'Feed twice daily • Does not cloud tank water',
        featured: 0,
      },
    ];

    const insertProd = db.prepare(`
      INSERT INTO products (name, slug, category_id, price, mrp, in_stock, stock_qty, images, videos, description, care_notes, featured)
      VALUES (?, ?, ?, ?, ?, ?, ?, '[]', '[]', ?, ?, ?)
    `);

    for (const p of products) {
      insertProd.run(
        p.name,
        slugify(p.name),
        catMap[p.category] || null,
        p.price,
        p.mrp,
        p.in_stock,
        p.stock_qty,
        p.description,
        p.care_notes,
        p.featured
      );
    }
  }

  // Strip any previously seeded stock product images (/media/products/ or /images/) while preserving user-uploaded /uploads/ media
  const existingProds = db.prepare('SELECT id, images FROM products').all();
  const clearProdImgs = db.prepare('UPDATE products SET images = ? WHERE id = ?');
  for (const row of existingProds) {
    try {
      const imgs = JSON.parse(row.images || '[]');
      const filtered = imgs.filter((u) => !String(u).startsWith('/media/products/') && !String(u).startsWith('/images/'));
      if (filtered.length !== imgs.length) {
        clearProdImgs.run(JSON.stringify(filtered), row.id);
      }
    } catch {
      // ignore malformed JSON
    }
  }

  // Clean stock product images inside existing orders' item snapshots too
  const existingOrders = db.prepare('SELECT id, items FROM orders').all();
  const updateOrdItems = db.prepare('UPDATE orders SET items = ? WHERE id = ?');
  for (const ord of existingOrders) {
    try {
      const items = JSON.parse(ord.items || '[]');
      let changed = false;
      const next = items.map((it) => {
        if (it.image && (String(it.image).startsWith('/media/products/') || String(it.image).startsWith('/images/'))) {
          changed = true;
          return { ...it, image: '' };
        }
        return it;
      });
      if (changed) updateOrdItems.run(JSON.stringify(next), ord.id);
    } catch {
      // ignore
    }
  }

  // Mark initial Best Sellers if none are set yet
  const bsCount = db.prepare('SELECT COUNT(*) as cnt FROM products WHERE is_best_seller = 1').get().cnt;
  if (bsCount === 0) {
    db.prepare(`
      UPDATE products SET is_best_seller = 1
      WHERE name IN (
        'Water Primrose',
        'Pink Miniature Bowl Lotus Tuber (Pre-Sprouted)',
        '10 Aquarium Plants Combo Offer (Beginner Pack)',
        'Amazon Sword (Echinodorus Bleheri) — Potted'
      )
    `).run();
  }

  // Assign realistic Tropical Zone-style aquascaping specs to seeded products if placement is default
  db.prepare("UPDATE products SET light_level = 'High', co2_level = 'Low', difficulty = 'Easy', placement = 'Outdoor / Pond' WHERE name IN ('Water Primrose', 'Water Snowflakes White', 'Water Snowflake (Nymphoides hydrophylla)', 'Pink Miniature Bowl Lotus Tuber (Pre-Sprouted)')").run();
  db.prepare("UPDATE products SET light_level = 'Low', co2_level = 'Low', difficulty = 'Easy', placement = 'Floating' WHERE name LIKE '%Floater%'").run();
  db.prepare("UPDATE products SET light_level = 'Medium', co2_level = 'Low', difficulty = 'Medium', placement = 'Background' WHERE name LIKE '%Rotala%'").run();
  db.prepare("UPDATE products SET light_level = 'Low', co2_level = 'Low', difficulty = 'Easy', placement = 'Foreground' WHERE name LIKE '%Anubias%' OR name LIKE '%Cryptocoryne%'").run();

  // Seed default scheduled promotions (Best Seller Push & Festival Offer template)
  const promoCount = db.prepare('SELECT COUNT(*) as cnt FROM promotions').get().cnt;
  if (promoCount === 0) {
    db.prepare(`
      INSERT INTO promotions (
        title, subtitle, badge_text, discount_percent, target_type,
        start_date, end_date, days_of_week, start_time, end_time, enabled
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Best Sellers Tank Boost Offer',
      'Extra savings on our top-selling live aquatic plants & lotus combos!',
      'BEST SELLER DEAL',
      10,
      'BEST_SELLERS',
      '',
      '',
      '0,1,2,3,4,5,6',
      '00:00',
      '23:59',
      1
    );

    db.prepare(`
      INSERT INTO promotions (
        title, subtitle, badge_text, discount_percent, target_type,
        start_date, end_date, days_of_week, start_time, end_time, enabled
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      'Diwali & Festive Aquascape Sale 🪔',
      'Festival special discount across all aquarium plants & bowls',
      'FESTIVAL OFFER',
      15,
      'ALL',
      '',
      '',
      '0,5,6',
      '18:00',
      '23:00',
      0
    );
  }

  // Ensure seeded sample order #14371973 exists and is marked wa_verified=1 so the demo link shows QR directly
  const orderCount = db.prepare('SELECT COUNT(*) as cnt FROM orders').get().cnt;
  if (orderCount === 0) {
    const sampleItems = [
      { productId: 1, name: 'Water Primrose', price: 50, mrp: 99, qty: 1, image: '' },
      { productId: 2, name: 'Water Snowflakes White', price: 50, mrp: 100, qty: 1, image: '' },
      {
        productId: 3,
        name: 'Water Snowflake (Nymphoides hydrophylla)',
        price: 50,
        mrp: 110,
        qty: 1,
        image: '',
      },
    ];
    db.prepare(`
      INSERT INTO orders (
        order_number, short_code, customer_name, customer_phone,
        address_line, city, state, pincode, instructions,
        items, item_total, delivery_charge, grand_total,
        payment_method, payment_status, order_status, utr_number, wa_verified, split_payments
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, '[]')
    `).run(
      '14371973',
      'tcupUItf',
      'Arjun Nair',
      '9876543210',
      '14/22 Lotus Garden Lane, Edappally',
      'Kochi',
      'Kerala',
      '682024',
      'Pack with wet tissue wrap for transit',
      JSON.stringify(sampleItems),
      150,
      190,
      340,
      'UPI_WHATSAPP',
      'UNPAID',
      'PROCESSING',
      ''
    );
  } else {
    db.prepare("UPDATE orders SET wa_verified = 1 WHERE short_code = 'tcupUItf'").run();
  }

  // Seed initial verified customer reviews for Amazon-style trust breakdown
  const revCount = db.prepare('SELECT COUNT(*) as cnt FROM site_reviews').get().cnt;
  if (revCount === 0) {
    const starterAccounts = [
      { name: 'Ritu Sharma (Mumbai)', email: 'ritu.m@demo.local', provider: 'google' },
      { name: 'Aarav Kulkarni (Bengaluru)', email: 'aarav.b@demo.local', provider: 'email' },
      { name: 'Sneha Joshi (Pune)', email: 'sneha.p@demo.local', provider: 'facebook' },
    ];
    for (const acc of starterAccounts) {
      db.prepare('INSERT OR IGNORE INTO customer_accounts (name, email, auth_provider, verified) VALUES (?, ?, ?, 1)').run(
        acc.name,
        acc.email,
        acc.provider
      );
    }
    const starterReviews = [
      {
        product_id: null,
        author_name: 'Ritu Sharma (Mumbai)',
        author_email: 'ritu.m@demo.local',
        auth_provider: 'google',
        rating: 5,
        title: 'Fresh green plants & same-day Mumbai Porter delivery!',
        comment:
          'Ordered Anubias, Amazon Sword & Red Root Floaters. Packed cleanly with wet moisture wrap, zero melting, and the WhatsApp billing to 9619001470 was super polite and quick.',
        helpful_count: 14,
      },
      {
        product_id: null,
        author_name: 'Aarav Kulkarni (Bengaluru)',
        author_email: 'aarav.b@demo.local',
        auth_provider: 'email',
        rating: 5,
        title: 'Healthy nursery stock & genuine bowl lotus tubers',
        comment:
          'My Pink Miniature Bowl Lotus already had healthy white runners when it arrived in Bengaluru. Already sending new floating pads after 6 days!',
        helpful_count: 9,
      },
      {
        product_id: null,
        author_name: 'Sneha Joshi (Pune)',
        author_email: 'sneha.p@demo.local',
        auth_provider: 'facebook',
        rating: 4,
        title: 'Great liquid fertilizer & helpful care advice',
        comment:
          'Macro & Micro liquid growth booster cleared yellow leaf pinholes in my low-tech 2ft tank within two weeks.',
        helpful_count: 5,
      },
    ];
    const insertRev = db.prepare(`
      INSERT INTO site_reviews (product_id, author_name, author_email, auth_provider, rating, title, comment, helpful_count, verified_purchase, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'APPROVED')
    `);
    for (const r of starterReviews) {
      insertRev.run(r.product_id, r.author_name, r.author_email, r.auth_provider, r.rating, r.title, r.comment, r.helpful_count);
    }
  }

  // Seed initial SEO blog articles targeting India + UAE / Qatar NRI audience
  const blogCount = db.prepare('SELECT COUNT(*) as cnt FROM blog_posts').get().cnt;
  if (blogCount === 0) {
    const starterPosts = [
      {
        slug: 'low-tech-aquarium-plants-indian-summers-no-co2',
        title: 'Top 8 Hardy Low-Tech Aquarium Plants for Indian Homes (Zero CO₂ Required)',
        excerpt:
          'Beginner-friendly aquatic plants from our Dahisar East Mumbai nursery that thrive in warm Indian tap water (24–30°C) without pressurized CO₂.',
        content:
          'Keeping a lush green planted aquarium in Mumbai, Delhi, Bengaluru, or Chennai does not require expensive CO₂ cylinders.\n\n' +
          '1. Anubias Nana & Anubias Barteri: Tie onto driftwood or basalt rock — slow-growing, algae-resistant, and nearly indestructible.\n' +
          '2. Cryptocoryne Wendtii: Bronze-green rosette plant that flourishes in low-to-medium LED lighting.\n' +
          '3. Amazon Sword (Echinodorus Bleheri): Dramatic background centerpiece when paired with clean root tabs.\n' +
          '4. Red Root Floaters & Frogbit: Absorb excess nitrates quickly while giving dwarf shrimps natural canopy shade.\n\n' +
          'Need help picking a combo for your tank dimensions? Tap Order via WhatsApp on 9619001470 for personal guidance and same-day Mumbai Porter or PAN-India air dispatch!',
        category: 'Plant Care Guides',
        tags: 'low-tech, india aquascaping, anubias, no-co2, beginners',
        region_focus: 'PAN India (Mumbai, Delhi, Bengaluru, Pune)',
      },
      {
        slug: 'nri-guide-ordering-from-dubai-qatar-india-aquarium-compliance',
        title: 'Dubai, Abu Dhabi & Qatar NRIs: Ordering Aquascape Gifts for India & Export Compliance Guide',
        excerpt:
          'How Indian expats across UAE & Qatar order planted setups for family homes in India via WhatsApp/UPI, plus honest UAE MOCCAE & Qatar import rules for live flora & dry goods.',
        content:
          'We regularly hear from aquascapers living in Dubai, Sharjah, Abu Dhabi, and Doha (Qatar)!\n\n' +
          '• Gifting for Homes in India (100% Seamless): Message us on WhatsApp (+91 9619001470) from your UAE/Qatar phone, choose live plants, lotus tubers, or shrimp habitats for your family address in Mumbai or across India, and settle zero-fee via NRI UPI or direct invoice.\n' +
          '• Cross-Border Dry Aquascaping Supplies: Ceramic shelters, tools, dry fertilizers (within airline/courier limits), and inert decor can be quoted for international courier on request.\n' +
          '• Honest Regional Law Note for Live Plants & Fauna to UAE / Qatar: Importing live plants, soil, fishes, or shrimps directly into the UAE (MOCCAE) or Qatar (Agricultural Quarantine) legally requires official destination import permits and India PQIS Phytosanitary / Health certificates—regular courier parcels without permits are confiscated at customs.\n\n' +
          'Chat with us on WhatsApp (+91 9619001470) for honest shipping advice before ordering!',
        category: 'Regional & NRI Guide',
        tags: 'dubai, uae, qatar, nri, phytosanitary, shipping guide',
        region_focus: 'UAE (Dubai), Qatar (Doha) & India NRIs',
      },
      {
        slug: 'miniature-bowl-lotus-growing-guide-balcony-india',
        title: 'How to Grow Blooming Miniature Bowl Lotus on an Indian Balcony',
        excerpt:
          'Step-by-step sunlight, clayey soil prep, and fertilizer schedule to make pre-sprouted bowl lotus tubers bloom inside balcony ceramic bowls.',
        content:
          'Bowl lotus tubers love warm sunshine and calm standing water, making Mumbai and Indian balconies ideal.\n\n' +
          '1. Pick a Wide Non-Draining Tub or Ceramic Bowl (at least 14–18 inches wide and 8–10 inches deep).\n' +
          '2. Use Clean Garden Loam / Clayey Silt at the bottom (3–4 inches) — never fluffy cocopeat potting mix that floats and rots.\n' +
          '3. Gently tuck the tuber along the edge leaving the growing green tip facing upward in shallow water (2 inches above soil first).\n' +
          '4. Place in 5–6 hours of direct morning sunlight; add mosquito-safe tiny guppies once water settles!',
        category: 'Lotus & Pond Care',
        tags: 'bowl lotus, balcony pond, lotus tuber, dahisar nursery',
        region_focus: 'All India & Tropical Balconies',
      },
    ];
    const insertBlog = db.prepare(`
      INSERT INTO blog_posts (slug, title, excerpt, content, category, tags, region_focus, published)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `);
    for (const p of starterPosts) {
      insertBlog.run(p.slug, p.title, p.excerpt, p.content, p.category, p.tags, p.region_focus);
    }
  }

  // Upgrade starter Amazon Sword (₹100) with real nursery photos + Public Domain aquarium media + botanical micro-blog
  const swordCat = db.prepare("SELECT id FROM categories WHERE name = 'Amazon Sword' LIMIT 1").get();
  const starterSwordBlog =
    'Scientific Name & Complex: Genus Echinodorus (Family Alismataceae) — hobby Amazon Sword group encompassing Echinodorus grisebachii (syn. E. bleheri) and broad heartleaf flowering forms Echinodorus cordifolius / Echinodorus grandiflorus.\n\n' +
    'Origin & Habitat: Native to tropical South & Central America (Amazon Basin, Brazil, Paraguay), naturally growing along shallow riverbanks and sunlit marshes.\n\n' +
    'Emersed Nursery Advantage vs. Submerged Tank Growth: Cultivated above water in our sunlit Dahisar nursery for thick, pest-free roots and strong crowns. When planted underwater in your aquarium, older spade-shaped emersed leaves gradually transition to long, lush underwater lance leaves over 2–3 weeks.\n\n' +
    'Uses & Care Tips: Classic background centerpiece for 1.5ft–4ft aquariums, community fish shelter, and open balcony tub ponds. Heavy root feeder — press a root tab under the gravel and keep the crown slightly above substrate at 22–28°C (pH 6.5–7.5, Low–Medium light).';

  const starterSwordTankLooks = [
    {
      url: '/uploads/echinodorus-tank-pd.jpg',
      type: 'image',
      caption: 'Submerged Amazon Sword growth inside a planted community aquarium (Public Domain)',
    },
    {
      url: '/uploads/echinodorus-bleheri-pd.jpg',
      type: 'image',
      caption: 'Mature underwater rosette form under LED tank lighting (Public Domain)',
    },
    {
      url: '/uploads/amazon-sword-mother-tub.jpg',
      type: 'image',
      caption: 'Healthy emersed nursery mother tub raised in sunlit Mumbai outdoor conditions',
    },
    {
      url: '/uploads/amazon-sword-flower-tub.jpg',
      type: 'image',
      caption: 'Echinodorus flowering stalk with 3-petal white blooms that sprout free baby plantlets',
    },
  ];

  const existingStarterSword = db
    .prepare("SELECT id, images FROM products WHERE slug = 'amazon-sword-echinodorus-bleheri-potted' OR id = 6")
    .get();
  if (existingStarterSword && JSON.parse(existingStarterSword.images || '[]').length === 0) {
    db.prepare(`
      UPDATE products
      SET name = ?, price = 100, mrp = 180, in_stock = 1, featured = 1, is_best_seller = 0,
          images = ?, tank_looks = ?, description = ?, care_notes = ?, blog_article = ?,
          light_level = 'Medium', co2_level = 'Low', difficulty = 'Easy', placement = 'Background'
      WHERE id = ?
    `).run(
      'Amazon Sword Plant (Echinodorus — Starter Nursery Stock)',
      JSON.stringify([
        '/uploads/amazon-sword-hand-1.jpg',
        '/uploads/amazon-sword-hand-2.jpg',
        '/uploads/echinodorus-bleheri-pd.jpg',
      ]),
      JSON.stringify(starterSwordTankLooks),
      'Hardy nursery-grown Amazon Sword (Echinodorus sp.) starter rosette — ideal lush green centerpiece/background plant for freshwater aquariums & outdoor tubs.',
      'Origin: Amazon Basin / Americas • Moderate light • Heavy root feeder (add root tab) • Keep crown above gravel',
      starterSwordBlog,
      existingStarterSword.id
    );
  }

  // Separately list Amazon Sword Giant Mother Plant (Flowering Size) at ₹800
  const giantSwordSlug = 'amazon-sword-giant-mother-plant-flowering-echinodorus';
  const existingGiantSword = db.prepare('SELECT id FROM products WHERE slug = ?').get(giantSwordSlug);
  if (!existingGiantSword) {
    const giantBlog =
      'Scientific Name: Echinodorus cordifolius / Echinodorus grandiflorus & grisebachii Giant Mother Colony (Family Alismataceae).\n\n' +
      'Origin: Tropical Americas & Amazon River wetlands. Famous worldwide as both a dramatic showpiece background plant and an outdoor tub/pond margin centerpiece.\n\n' +
      'Why Buy a Giant Mother Plant? Already mature at full flowering height with a dense root crown and active flower spikes! Along each upright stalk, miniature 3-petaled white Echinodorus flowers bloom and naturally form baby adventitious plantlets at the nodes — letting aquascapers and breeders harvest 5–15+ baby Amazon Swords from a single mother plant.\n\n' +
      'Aquarium & Pond Tub Uses: Thrives both emersed in sunlit balcony/terrace ceramic tubs with duckweed & guppies, or trimmed and submerged in large 3ft–6ft planted tanks.';

    db.prepare(`
      INSERT INTO products (
        name, slug, category_id, price, mrp, in_stock, stock_qty,
        images, videos, tank_looks, description, care_notes, blog_article,
        featured, is_frozen, is_best_seller, offer_badge,
        light_level, co2_level, difficulty, placement
      ) VALUES (?, ?, ?, ?, ?, 1, 6, ?, '[]', ?, ?, ?, ?, 1, 0, 0, 'MOTHER COLONY', 'Medium', 'Low', 'Easy', 'Background')
    `).run(
      'Amazon Sword Giant Mother Plant — Flowering Size (Echinodorus)',
      giantSwordSlug,
      swordCat ? swordCat.id : 8,
      800,
      1299,
      JSON.stringify([
        '/uploads/amazon-sword-mother-tub.jpg',
        '/uploads/amazon-sword-flower-tub.jpg',
        '/uploads/echinodorus-tank-pd.jpg',
      ]),
      JSON.stringify([
        ...starterSwordTankLooks,
        {
          url: '/uploads/amazon-sword-hand-1.jpg',
          type: 'image',
          caption: 'Size of young starter runners propagated from this mother colony',
        },
      ]),
      'Full-grown flowering Giant Mother Colony Amazon Sword (Echinodorus) ready for large aquariums, balcony tub ponds, and producing multiple baby runner plantlets.',
      'Mature Flowering Crown • Produces Baby Runners • Ideal for Large Tanks & Sunlit Pond Tubs • Root-Tab Fed',
      giantBlog
    );
  }
}
