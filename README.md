# MoonStar Cart Aqua — Live Aquatic Plants & Aquascaping Storefront

![MoonStar Cart Aqua Landing Page](./docs/landing-preview.png)

Full-stack e-commerce storefront, Verified Hobbyist Reviews Hub, and Direct Zero-Fee WhatsApp Billing platform for **MoonStar Cart Aqua** (`Angel Aquarium, Dahisar East, Mumbai - 400068`), built with **React, Vite, Tailwind CSS, Express, and Node `node:sqlite`**.

---

## Screenshots & Feature Showcase

### 1. Product Catalog & Live Nursery Stock (`Amazon Sword ₹100 & ₹800`, Real Tank Media)
![Product Catalog and Real Nursery Stock](./docs/amazon-sword-catalog.png)

### 2. One-Tap Product & Store Social Sharing (WhatsApp, Facebook, FB Groups, Reddit & X)
![Product Social Share Menu with Live Pricing](./docs/product-share-menu.png)

- **Rich Link Cards Everywhere (`og:image` + Live Pricing):** Server-side Open Graph (`og:*`), `product:price:*`, `twitter:card="summary_large_image"` (`twitter:label1`/`data1` pricing, `twitter:image:alt`), and `<link rel="image_src">` injected on `/`, `/blog/*`, and every `/product/:id/:slug` route ([`server/index.js`](./server/index.js)).
- **Explicit Crawler Support (`/robots.txt`):** Allows `Twitterbot`, `redditbot`, `facebookexternalhit`, `WhatsApp`, `LinkedInBot`, and `TelegramBot` alongside AI discovery crawlers (`/llms.txt`, `/sitemap.xml`, `/api/catalog-feed.json`).
- **Hero Fallback & Per-Product Photos:** Products with uploaded gallery images share their exact photo; others cleanly fall back to [`public/media/social-share-hero.jpg`](./public/media/social-share-hero.jpg) (`1024×712` JPEG, under WhatsApp's 300 KB preview threshold).
- **One-Tap Share UI ([`ProductShareBar.jsx`](./src/components/ProductShareBar.jsx)):** Compact share dropdown on every product card + full share bar on product detail pages carrying live discounted `₹Price`, MRP savings %, and direct product links.

### 3. Free Multi-Platform Profile Sign-In, Blog Prompt & Glass-Blur "Coming Soon" Blogs
![Free Profile Sign-In and Blurred Coming Soon Blogs](./docs/profile-auth-coming-soon.png)

- **Did You Sign In Profile Before Visiting Blog? ([`BlogSignInPromptModal.jsx`](./src/components/BlogSignInPromptModal.jsx)):** Clicking **Aquascaping Blog** anywhere (Hero, Navbar, Footer, Coming Soon shelf, or `/blog`) asks signed-out visitors if they signed into their profile first, with 1-click **Sign In / Create Profile First** (auto-continues to the blog after login), **Yes, Already Signed In**, or **Skip**.
- **100% Free Customer Authentication ([`ProfileAuthModal.jsx`](./src/components/ProfileAuthModal.jsx)):** Supports **Google** (50k/mo free tier), **Facebook**, **Email OTP**, **Phone OTP**, and **Telegram Bot** login, storing platform classification cleanly in Customer CRM.
- **Frosted Glass-Blur "Coming Soon" Over Blogs ([`ComingSoonBlogsBlur.jsx`](./src/components/ComingSoonBlogsBlur.jsx)):** Translucent glass-blur **Coming Soon / Blogs Launching Soon** showcase overlaid on blurred aquascaping blog preview cards at the bottom of the storefront and `/blog` (adapted for both Light & Black Dark themes).
- **External Blog & Community Linking ([`blogLink.js`](./src/utils/blogLink.js)):** Connects seamlessly to the standalone **Blogina** magazine/community hub, plus an admin-editable minimized **Nursery Mini-Blog** ([`MiniBlogAccordion.jsx`](./src/components/MiniBlogAccordion.jsx)) and per-product minimized care summaries.

### 4. Amazon-Style Verified Customer Reviews, Photos & Videos Over Planted Tank Backdrop
![Verified Customer Reviews Over Planted Tank Backdrop](./docs/reviews-backdrop.png)

- **Planted Tank Frosted Backdrop ([`AmazonReviewsSection.jsx`](./src/components/AmazonReviewsSection.jsx)):** Verified review summary bars, customer photo/video gallery, and individual comment cards float in frosted glass cards over [`public/media/reviews-aquascape-bg.jpg`](./public/media/reviews-aquascape-bg.jpg).
- **Multi-File Photo & Video Uploads:** Verified reviewers can attach photos and unboxing videos directly to reviews (persisted to `site_reviews` and synced to `customers` CRM).
- **Admin Moderation (`Reviews & Accounts` tab):** Store owner can hide/approve/delete reviews or media and keep or delete verified reviewer accounts.

### 5. Admin-Only Front Website Timed Promo Popup (Flash / Seasonal / Festival)
![Admin Timed Promo Popup Editor](./docs/admin-promo-popup.png)

- **Configurable Landing Delay ([`PromoOfferPopup.jsx`](./src/components/PromoOfferPopup.jsx)):** Appears in front of visitors after your chosen landing delay (default `180` seconds = **3 minutes**, configurable down to `5s` or up to custom minutes/schedules).
- **Minimisable & Cancellable UX:** Visitors can **Minimize** the popup into a floating bottom-right corner pill (`⚡ Flash Sale`, `🌿 Seasonal Sale`, `🪔 Festival Offer`) to reopen anytime, or **Cancel (`×`)** with configurable cooldown (`15` mins or once per visit).
- **Strictly Admin-Controlled ([`AdminPromoPopupCard.jsx`](./src/components/AdminPromoPopupCard.jsx)):** Locked behind `/admin` (local host check + Admin PIN) with 1-click **Flash Discount**, **Seasonal Sale**, **Festival Sale** presets, live countdown timer (`End Date & Time`), and instant import from scheduled offers.

---

## Core Storefront, Checkout & Security Features

- **Glassy UI, Blue Liquid Neumorphic Controls & Light / Dark Theme**:
  - Instant **White & Sleek Black Dark Mode** toggle (`Moon/Sun`) + GPU-friendly **Ocean-Blue & Phoenix-Orange Liquid Neumorphic Buttons** (`.neu-btn`, `.neu-btn-primary`, `.neu-btn-amber`, `.neu-btn-dark`).
  - Custom SVG **Moonstar Phoenix-Fish in Emerald-Blue Crescent Moon** logo (`MoonstarLogo`) and matching SVG favicon (`/favicon.svg`).
- **Full-Bleed Aquascape Video Hero** (`public/media/aquascape-hero.mp4`) with Play/Pause toggle & Trust Strip (`PAN India Dispatch`, `Direct WhatsApp Billing`, `Healthy Nursery Stock`).
- **Aquascaper Discovery & Product Detail UX**:
  - Header live search autocomplete, Wishlist (`❤️ Saved`), and facet filters (**Light**, **Difficulty**, **Placement**, **Stock**, **Sort**).
  - Interactive **Amazon-Style Hover/Tap Image Zoom**, **"How It Looks in Tank"** carousel, 4-column **Plant Specs**, **Water Parameters** (`22–27°C · pH 6.2–7.4`), **Start Small. Grow Big.** guide, and **FAQs** (including India & Dubai/Qatar NRI shipping laws).
- **Smart WhatsApp Community Pop-In ([`WhatsAppCommunityPopin.jsx`](./src/components/WhatsAppCommunityPopin.jsx))**:
  - Activates only after 3+ minutes on site and bottom/mid-catalog scroll, respects a 15-minute cooldown after 1st cancel, stops after 2 cancels or once joined, and logs join/dismiss events to DB.
- **Direct WhatsApp Bill Checkout (0% Gateway Fee — `9619001470`)**:
  - Supports **PAN-India Express Air** and **Mumbai Same-Day Delivery (Porter)**, opening WhatsApp DM with full itemized bill, address & customer details so the owner collects UPI payment directly in chat.
  - Archived direct UPI QR / split-pay components preserved in [`beyond-whatsapp-payments/`](./beyond-whatsapp-payments/).
  - Verified Email Discount (`5% OFF` via Free Screen Code, **Brevo**, or **Resend**), 3-Tier Free Gifts/Shipping bar, Gift Wrap (`+₹99`), PIN code delivery estimator, and `/catalog` PDF price list.
- **India DPDP Act 2023 Compliance & Cybersecurity**:
  - Explicit DPDP 2023 checkout consent + interactive Data Access & Erasure vault on [`/policy?tab=dpdp`](./src/pages/PolicyPage.jsx) (with encrypted AES-256-GCM archival backup of erased records in Admin).
  - Parameterized SQLite queries, security headers, API sliding-window rate limiters, `/api/health`, and 24×7 Telegram uptime monitor ([`scripts/monitor-24x7.mjs`](./scripts/monitor-24x7.mjs)).
  - Pilot hosting & Cloudflare Tunnel guide: [`PILOT-HOSTING-SECURITY-GUIDE.md`](./PILOT-HOSTING-SECURITY-GUIDE.md).
- **Owner Admin Dashboard (`/admin`, default PIN `lotus123`)**:
  - Add / Edit / Delete / **Long-Term Freeze** products, schedule **Offers & Festivals**, manage **Customer CRM** & orders, edit **Blog & AI SEO** (`/blog`, `/llms.txt`, `/sitemap.xml`), and configure free **Telegram Bot** alerts.

---

## Run Locally
```bash
npm install
npm run build
npm start
```
Open `http://localhost:4000` (Admin Dashboard: `http://localhost:4000/admin`).
