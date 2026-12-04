# MOONSTAR AQUA — Live Aquatic Plants & Aquascaping Storefront

Full-stack e-commerce storefront & WhatsApp/Direct-UPI order platform for **MOONSTAR AQUA**, built with React, Vite, Tailwind CSS, Express, and Node's built-in `node:sqlite`.

## Features
- **Full-Bleed Aquascape Video Hero** (`public/media/aquascape-hero.mp4`)
- **Prepaid Direct UPI + WhatsApp Checkout (No COD)**:
  - Mobile OTP Verification (Free Instant / WhatsApp-Assisted / Fast2SMS / Webhook)
  - WhatsApp Human-Verify QR Gate (verify real buyers on WhatsApp before unlocking UPI QR)
  - UPI Split Pay for orders above `₹2,000`
  - Exact WhatsApp receipt format with shareable `/order-status/<code>` link
- **Indian Customer UX (inspired by anubias.in)**:
  - Bottom-right live Indian buyer social-proof notifications
  - 6-digit Indian PIN code delivery estimator
  - 3-Step Live-Arrival Guarantee & Best Sellers showcase
  - Shareable Full Catalog & Printable PDF Price List (`/catalog`)
- **Owner Admin Dashboard (`/admin`, default PIN `lotus123`)**:
  - Add / Edit / Delete / **Freeze** products, upload product photos & videos
  - Push **Best Sellers** & schedule **Offers / Festivals** by dates, days of week, and IST timings
  - Forever-free **Telegram Bot** alerts & packing reminders

## Run Locally
```bash
npm install
npm run build
npm start
```
Open `http://localhost:4000`.
