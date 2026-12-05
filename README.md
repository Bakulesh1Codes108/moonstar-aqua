# MoonStar Cart Aqua — Live Aquatic Plants & Aquascaping Storefront

![MoonStar Cart Aqua Landing Page](./docs/landing-preview.png)

Full-stack e-commerce storefront & Direct WhatsApp billing platform for **MoonStar Cart Aqua**, built with React, Vite, Tailwind CSS, Express, and Node's built-in `node:sqlite`.

## Features
- **Glassy UI, Blue Liquid Neumorphic Controls & White / Black Dark Theme**:
  - Instant lightweight **White & Sleek Black Dark Mode** toggle (`Moon/Sun`) persisted per browser with GPU-friendly **Ocean-Blue & Phoenix-Orange Liquid Neumorphic Buttons** (`.neu-btn`, `.neu-btn-primary`, `.neu-btn-amber`, `.neu-btn-dark`)
  - Frosted glassmorphism surfaces (`.glass-header`, `.glass-panel`, `.glass-card`)
  - Custom SVG **Moonstar Phoenix-Fish in Emerald-Blue Crescent Moon** logo (`MoonstarLogo`) and matching SVG favicon (`/favicon.svg`)
- **Full-Bleed Aquascape Video Hero** (`public/media/aquascape-hero.mp4`) with unobtrusive Play/Pause toggle & Trust & Proof strip
- **Aquascaper Discovery (Tropical Zone + BunnyCart-Inspired UX)**:
  - Instant **Header Live Search Autocomplete** by plant name, category, light, or placement
  - **Wishlist (`❤️ Saved`)** persistence + facet filters by **Light**, **Difficulty**, **Placement**, **Stock**, and **Sort**
  - Care micro-badges on product cards, a 4-column **Plant Specs** matrix (`Difficulty`, `Light`, `CO₂`, `Placement`), **Water Parameters** (`Temp: 22–27°C · pH: 6.2–7.4`), **4 Verified Nursery Trust Ink Stamps**, and a **Blog-Style Botanical Guide** (`blog_article`, editable in `/admin`) on product pages
  - **"Start Small. Grow Big."** 4-step beginner aquascape guide & interactive **FAQ Accordion**
- **Floating Tropical-Style Chat Concierge & Organic Social Proof**:
  - Bottom-right frosted **Chat Box Widget** (`Ask an Expert`, `Join VIP Community`, Beginner Plant Picks, Shipping Info, Order Tracker, and direct WhatsApp composer)
  - Calm, one-by-one **Bottom-Left Real-Time Proof** randomly alternating single orders, multi-buyer groups, and 3-buyer batches across organic intervals
- **Store Location**: `Angel Aquarium, near Maruti Nagar, Ashokvan, Dahisar East, Mumbai - 400068`
- **Customizable Store Headers & Pause Banner** (`Store & UPI Settings` in `/admin`):
  - Custom top announcement bar + toggleable `"Orders Are Paused"` operational header notice
- **Direct WhatsApp Bill Checkout (Owner Collects UPI in Chat — `9619001470`)**:
  - Delivery choice between **PAN-India Express Air** and **Mumbai Same-Day Delivery (Porter)**
  - Checkout immediately opens WhatsApp DM from the customer to `9619001470` carrying full **Itemized Bill, Name, Mobile Number, Delivery Method & Address**, with manual owner UPI ID collection directly on WhatsApp
  - Archived **Direct UPI QR / UPI Intent / Split Pay (> ₹2,000) / UTR** components preserved in [`beyond-whatsapp-payments/`](./beyond-whatsapp-payments/) for effortless future reactivation
  - Shareable `/order-status/<code>` summary page & Mobile OTP option (configurable in Admin)
  - **Verified Email Discount (Extra 5% OFF)**: supports Free Instant Screen Code, **Brevo** (300/day free), or **Resend** (100/day free)
  - **Live Fishes, Shrimps, Snails & Plants Checkout Terms**: customizable directly from `/admin`
- **India DPDP Act 2023 Compliance & Cybersecurity**:
  - Explicit DPDP 2023 checkout consent + interactive Data Access & Erasure tool on [`/policy?tab=dpdp`](./src/pages/PolicyPage.jsx)
  - Parameterized SQLite queries, HTTP security headers, API sliding-window rate limiters, `/api/health`, and 24x7 Telegram monitor ([`scripts/monitor-24x7.mjs`](./scripts/monitor-24x7.mjs))
  - Pilot hosting, Cloudflare Tunnel setup, capacity & cyber guide: [`PILOT-HOSTING-SECURITY-GUIDE.md`](./PILOT-HOSTING-SECURITY-GUIDE.md)
- **Indian Customer UX & Rewards**:
  - 3-Tier **"Unlock Free Gifts & Shipping"** progress bar + 1-click cross-sells + Gift Wrap (`+₹99`)
  - 6-digit Indian PIN code delivery estimator & 3-Step Live-Arrival Guarantee
  - Shareable Full Catalog & Printable PDF Price List (`/catalog`)
- **Owner Admin Dashboard (`/admin`, default PIN `lotus123`)**:
  - **Customer Profiles CRM (`Customers` tab)**: auto-saves customer mobile, email, address, order count, total spent, and expandable past orders on checkout, with editable owner remarks, customer kind/tags, and review notes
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
