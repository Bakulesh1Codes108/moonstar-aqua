# Archived Beyond-WhatsApp Payment Modules (Direct UPI / QR / Split Pay)

These files were preserved on `2026-12-05` before switching the live storefront to **Direct WhatsApp Bill Checkout** (where the customer checks out their cart, sends the full itemized bill + name + mobile number + address straight to `9619001470` via WhatsApp DM, and the owner collects payment manually via their own UPI ID).

## Preserved Files
- **`CartPage.direct-upi.jsx`** — Checkout with `Pay Online via UPI Link / QR + WhatsApp` and `Send Order to WhatsApp & Pay Later` options + OTP gate.
- **`OrderStatusPage.direct-upi.jsx`** — Scannable dynamic UPI QR code (`qrcode`), `upi://pay` GPay/PhonePe/Paytm intent buttons, RBI/NPCI **UPI Split Pay** (> ₹2,000), **12-digit UTR Reference submission**, and **WhatsApp Human-Verify QR Unlock Gate**.
- **`whatsapp.direct-upi.js`** — Original receipt & UPI helper formatting.

## How to Reactivate in the Future
Backend routes (`POST /api/orders/:code/submit-utr`, `PUT /api/admin/orders/:id` WhatsApp QR unlock, and `settings.upi_id` / `upi_split_threshold`) remain untouched in `server/index.js`. To restore on-site Direct UPI QR checkout later, copy these 3 files back to:
- `src/pages/CartPage.jsx`
- `src/pages/OrderStatusPage.jsx`
- `src/utils/whatsapp.js`
and rebuild (`npm run build`).
