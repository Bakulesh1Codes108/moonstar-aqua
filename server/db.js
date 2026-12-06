import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataDir = path.join(rootDir, 'data');
const uploadsDir = path.join(rootDir, 'uploads');

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(uploadsDir, { recursive: true });

export const dbPath = path.join(dataDir, 'store.sqlite');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    emoji TEXT DEFAULT '🌿',
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    category_id INTEGER,
    price REAL NOT NULL,
    mrp REAL,
    in_stock INTEGER DEFAULT 1,
    stock_qty INTEGER DEFAULT 25,
    images TEXT DEFAULT '[]',
    videos TEXT DEFAULT '[]',
    description TEXT DEFAULT '',
    care_notes TEXT DEFAULT '',
    blog_article TEXT DEFAULT '',
    featured INTEGER DEFAULT 0,
    is_frozen INTEGER DEFAULT 0,
    freeze_reason TEXT DEFAULT '',
    is_best_seller INTEGER DEFAULT 0,
    offer_badge TEXT DEFAULT '',
    light_level TEXT DEFAULT 'Low',
    co2_level TEXT DEFAULT 'Low',
    difficulty TEXT DEFAULT 'Easy',
    placement TEXT DEFAULT 'Midground',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS promotions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    badge_text TEXT DEFAULT 'OFFER',
    discount_percent REAL DEFAULT 0,
    target_type TEXT DEFAULT 'ALL',
    target_category_id INTEGER,
    start_date TEXT DEFAULT '',
    end_date TEXT DEFAULT '',
    days_of_week TEXT DEFAULT '0,1,2,3,4,5,6',
    start_time TEXT DEFAULT '00:00',
    end_time TEXT DEFAULT '23:59',
    enabled INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    short_code TEXT UNIQUE NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT NOT NULL,
    customer_email TEXT DEFAULT '',
    address_line TEXT NOT NULL,
    city TEXT DEFAULT '',
    state TEXT DEFAULT '',
    pincode TEXT DEFAULT '',
    instructions TEXT DEFAULT '',
    items TEXT NOT NULL,
    item_total REAL NOT NULL,
    delivery_charge REAL NOT NULL,
    grand_total REAL NOT NULL,
    payment_method TEXT DEFAULT 'UPI_WHATSAPP',
    payment_status TEXT DEFAULT 'UNPAID',
    order_status TEXT DEFAULT 'PLACED',
    utr_number TEXT DEFAULT '',
    wa_verified INTEGER DEFAULT 0,
    split_payments TEXT DEFAULT '[]',
    free_gift_included TEXT DEFAULT '',
    gift_wrap INTEGER DEFAULT 0,
    gift_wrap_fee REAL DEFAULT 0,
    shipping_method TEXT DEFAULT 'PAN_INDIA_AIR',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS otp_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT NOT NULL,
    code TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    verified INTEGER DEFAULT 0,
    attempts INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    address_line TEXT DEFAULT '',
    city TEXT DEFAULT '',
    state TEXT DEFAULT '',
    pincode TEXT DEFAULT '',
    tags TEXT DEFAULT '',
    remarks TEXT DEFAULT '',
    review_note TEXT DEFAULT '',
    total_orders INTEGER DEFAULT 0,
    total_spent REAL DEFAULT 0,
    email_verified INTEGER DEFAULT 0,
    marketing_email_optin INTEGER DEFAULT 0,
    last_order_at TEXT DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS email_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    code TEXT NOT NULL,
    discount_percent REAL DEFAULT 5,
    expires_at INTEGER NOT NULL,
    verified INTEGER DEFAULT 0,
    used INTEGER DEFAULT 0,
    attempts INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS dpdp_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',
    request_type TEXT NOT NULL,
    status TEXT DEFAULT 'OPEN',
    details TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customer_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT DEFAULT '',
    auth_provider TEXT DEFAULT 'email',
    verified INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS site_reviews (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER,
    author_name TEXT NOT NULL,
    author_email TEXT DEFAULT '',
    auth_provider TEXT DEFAULT 'email',
    account_id INTEGER,
    rating INTEGER NOT NULL,
    title TEXT DEFAULT '',
    comment TEXT NOT NULL,
    media_urls TEXT DEFAULT '[]',
    helpful_count INTEGER DEFAULT 0,
    verified_purchase INTEGER DEFAULT 1,
    status TEXT DEFAULT 'APPROVED',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS telegram_auth_sessions (
    token TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    status TEXT DEFAULT 'PENDING',
    telegram_id TEXT DEFAULT '',
    telegram_username TEXT DEFAULT '',
    expires_at INTEGER NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS blog_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    excerpt TEXT DEFAULT '',
    content TEXT NOT NULL,
    category TEXT DEFAULT 'Aquascaping Guides',
    tags TEXT DEFAULT '',
    region_focus TEXT DEFAULT 'India & NRIs (Dubai / Qatar)',
    cover_image TEXT DEFAULT '',
    author_name TEXT DEFAULT 'MoonStar Cart Aqua Nursery',
    published INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS community_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_id TEXT DEFAULT '',
    event_type TEXT NOT NULL,
    page_path TEXT DEFAULT '',
    customer_name TEXT DEFAULT '',
    customer_phone TEXT DEFAULT '',
    customer_email TEXT DEFAULT '',
    account_id INTEGER,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

export { rootDir, uploadsDir };

// Safe column migrations for existing databases
const prodCols = db.prepare('PRAGMA table_info(products)').all().map((c) => c.name);
if (!prodCols.includes('videos')) {
  db.exec("ALTER TABLE products ADD COLUMN videos TEXT DEFAULT '[]'");
}
if (!prodCols.includes('is_frozen')) {
  db.exec('ALTER TABLE products ADD COLUMN is_frozen INTEGER DEFAULT 0');
}
if (!prodCols.includes('is_best_seller')) {
  db.exec('ALTER TABLE products ADD COLUMN is_best_seller INTEGER DEFAULT 0');
}
if (!prodCols.includes('offer_badge')) {
  db.exec("ALTER TABLE products ADD COLUMN offer_badge TEXT DEFAULT ''");
}
if (!prodCols.includes('freeze_reason')) {
  db.exec("ALTER TABLE products ADD COLUMN freeze_reason TEXT DEFAULT ''");
}
if (!prodCols.includes('light_level')) {
  db.exec("ALTER TABLE products ADD COLUMN light_level TEXT DEFAULT 'Low'");
}
if (!prodCols.includes('co2_level')) {
  db.exec("ALTER TABLE products ADD COLUMN co2_level TEXT DEFAULT 'Low'");
}
if (!prodCols.includes('difficulty')) {
  db.exec("ALTER TABLE products ADD COLUMN difficulty TEXT DEFAULT 'Easy'");
}
if (!prodCols.includes('placement')) {
  db.exec("ALTER TABLE products ADD COLUMN placement TEXT DEFAULT 'Midground'");
}
if (!prodCols.includes('blog_article')) {
  db.exec("ALTER TABLE products ADD COLUMN blog_article TEXT DEFAULT ''");
}
if (!prodCols.includes('tank_looks')) {
  db.exec("ALTER TABLE products ADD COLUMN tank_looks TEXT DEFAULT '[]'");
}
const ordColsAfter = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
if (!ordColsAfter.includes('free_gift_included')) {
  db.exec("ALTER TABLE orders ADD COLUMN free_gift_included TEXT DEFAULT ''");
}
if (!ordColsAfter.includes('gift_wrap')) {
  db.exec('ALTER TABLE orders ADD COLUMN gift_wrap INTEGER DEFAULT 0');
}
if (!ordColsAfter.includes('gift_wrap_fee')) {
  db.exec('ALTER TABLE orders ADD COLUMN gift_wrap_fee REAL DEFAULT 0');
}
if (!ordColsAfter.includes('shipping_method')) {
  db.exec("ALTER TABLE orders ADD COLUMN shipping_method TEXT DEFAULT 'PAN_INDIA_AIR'");
}
const ordCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
if (!ordCols.includes('wa_verified')) {
  db.exec('ALTER TABLE orders ADD COLUMN wa_verified INTEGER DEFAULT 0');
}
if (!ordCols.includes('split_payments')) {
  db.exec("ALTER TABLE orders ADD COLUMN split_payments TEXT DEFAULT '[]'");
}
if (!ordCols.includes('customer_email')) {
  db.exec("ALTER TABLE orders ADD COLUMN customer_email TEXT DEFAULT ''");
}
if (!ordCols.includes('email_verified')) {
  db.exec('ALTER TABLE orders ADD COLUMN email_verified INTEGER DEFAULT 0');
}
if (!ordCols.includes('email_discount_amount')) {
  db.exec('ALTER TABLE orders ADD COLUMN email_discount_amount REAL DEFAULT 0');
}
if (!ordCols.includes('dpdp_consent')) {
  db.exec('ALTER TABLE orders ADD COLUMN dpdp_consent INTEGER DEFAULT 1');
}
if (!ordCols.includes('live_terms_accepted')) {
  db.exec('ALTER TABLE orders ADD COLUMN live_terms_accepted INTEGER DEFAULT 1');
}
if (!ordCols.includes('marketing_email_optin')) {
  db.exec('ALTER TABLE orders ADD COLUMN marketing_email_optin INTEGER DEFAULT 0');
}
const custCols = db.prepare('PRAGMA table_info(customers)').all().map((c) => c.name);
if (!custCols.includes('email_verified')) {
  db.exec('ALTER TABLE customers ADD COLUMN email_verified INTEGER DEFAULT 0');
}
if (!custCols.includes('marketing_email_optin')) {
  db.exec('ALTER TABLE customers ADD COLUMN marketing_email_optin INTEGER DEFAULT 0');
}
if (!custCols.includes('auth_platform')) {
  db.exec("ALTER TABLE customers ADD COLUMN auth_platform TEXT DEFAULT 'WhatsApp Direct'");
}
if (!custCols.includes('traffic_type')) {
  db.exec("ALTER TABLE customers ADD COLUMN traffic_type TEXT DEFAULT 'Human Verified'");
}
if (!custCols.includes('user_agent')) {
  db.exec("ALTER TABLE customers ADD COLUMN user_agent TEXT DEFAULT ''");
}
const acctCols = db.prepare('PRAGMA table_info(customer_accounts)').all().map((c) => c.name);
if (!acctCols.includes('telegram_id')) {
  db.exec("ALTER TABLE customer_accounts ADD COLUMN telegram_id TEXT DEFAULT ''");
}
if (!acctCols.includes('telegram_username')) {
  db.exec("ALTER TABLE customer_accounts ADD COLUMN telegram_username TEXT DEFAULT ''");
}
if (!acctCols.includes('traffic_type')) {
  db.exec("ALTER TABLE customer_accounts ADD COLUMN traffic_type TEXT DEFAULT 'Human Verified'");
}
if (!acctCols.includes('user_agent')) {
  db.exec("ALTER TABLE customer_accounts ADD COLUMN user_agent TEXT DEFAULT ''");
}
if (!acctCols.includes('last_seen_at')) {
  db.exec("ALTER TABLE customer_accounts ADD COLUMN last_seen_at TEXT DEFAULT ''");
}
if (!acctCols.includes('whatsapp_community_joined')) {
  db.exec('ALTER TABLE customer_accounts ADD COLUMN whatsapp_community_joined INTEGER DEFAULT 0');
}
if (!acctCols.includes('whatsapp_community_joined_at')) {
  db.exec("ALTER TABLE customer_accounts ADD COLUMN whatsapp_community_joined_at TEXT DEFAULT ''");
}
if (!custCols.includes('whatsapp_community_joined')) {
  db.exec('ALTER TABLE customers ADD COLUMN whatsapp_community_joined INTEGER DEFAULT 0');
}
if (!custCols.includes('whatsapp_community_status')) {
  db.exec("ALTER TABLE customers ADD COLUMN whatsapp_community_status TEXT DEFAULT ''");
}
if (!custCols.includes('whatsapp_community_joined_at')) {
  db.exec("ALTER TABLE customers ADD COLUMN whatsapp_community_joined_at TEXT DEFAULT ''");
}
if (!custCols.includes('review_media_urls')) {
  db.exec("ALTER TABLE customers ADD COLUMN review_media_urls TEXT DEFAULT '[]'");
}
