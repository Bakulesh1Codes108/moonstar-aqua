# MOONSTAR AQUA — Live Aquatic Plants & Aquascaping Storefront

![MOONSTAR AQUA Landing Page](./docs/landing-preview.png)

Full-stack e-commerce storefront & WhatsApp/Direct-UPI order platform for **MOONSTAR AQUA**, built with React, Vite, Tailwind CSS, Express, and Node's built-in `node:sqlite`.

## Features
- **Glassy UI & Custom Fish-in-Moon Branding**:
  - Frosted glassmorphism theme (`.glass-header`, `.glass-panel`, `.glass-card`) over an ambient emerald-aqua canvas
  - Custom SVG **Moonstar Fish-in-Moon** logo (`MoonstarLogo`) and matching SVG favicon
- **Full-Bleed Aquascape Video Hero** (`public/media/aquascape-hero.mp4`) with unobtrusive Play/Pause toggle & Trust & Proof strip
- **Aquascaper Discovery & Tropical Zone-Inspired Storefront**:
  - Facet filters by **Light** (`Low`, `Medium`, `High`), **Difficulty** (`Easy`, `Medium`, `Advanced`), **Stock**, and **Sort**
  - Care micro-badges on product cards and a 4-column **Plant Specs** matrix (`Difficulty`, `Light`, `CO₂`, `Placement`) on product pages
  - Interactive **Aquascaping & Live-Plant Delivery FAQ** accordion
- **Customizable Store Headers & Pause Banner** (`Store & UPI Settings` in `/admin`):
  - Custom top announcement bar + toggleable `"Orders Are Paused"` operational header notice
- **Prepaid Direct UPI + WhatsApp Checkout (No COD)**:
  - Delivery choice between **PAN-India Express Air** and **Mumbai Same-Day Delivery (Porter)**
  - Mobile OTP Verification (Free Instant / WhatsApp-Assisted / Fast2SMS / Webhook)
  - WhatsApp Human-Verify QR Gate (verify real buyers on WhatsApp before unlocking UPI QR)
  - UPI Split Pay for orders above `₹2,000`
  - Exact WhatsApp receipt format with shareable `/order-status/<code>` link
- **Indian Customer UX & Rewards**:
  - Bottom-right live Indian buyer social-proof notifications
  - 3-Tier **"Unlock Free Gifts & Shipping"** progress bar + 1-click cross-sells + Gift Wrap (`+₹99`)
  - 6-digit Indian PIN code delivery estimator & 3-Step Live-Arrival Guarantee
  - Shareable Full Catalog & Printable PDF Price List (`/catalog`)
- **Owner Admin Dashboard (`/admin`, default PIN `lotus123`)**:
  - Add / Edit / Delete / **Long-Term Freeze** products (with custom freeze reason, care specs, and uploaded photos/videos)
  - Push **Best Sellers** & schedule **Offers / Festivals** by dates, days of week, and IST timings
  - Forever-free **Telegram Bot** alerts & packing reminders

## Run Locally
```bash
npm install
npm run build
npm start
```
Open `http://localhost:4000`.
