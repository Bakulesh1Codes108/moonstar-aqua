import { discountPercent } from './whatsapp';

/**
 * Builds consistent URLs, live pricing captions, and share targets for any product
 * across WhatsApp, Facebook / FB Groups, X (Twitter), and Reddit.
 */
export function buildProductShareInfo(product, storeName = 'MoonStar Cart Aqua', originOverride = '') {
  const origin =
    originOverride || (typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '');
  const path = `/product/${product.id}/${product.slug}`;
  const url = origin ? `${origin}${path}` : path;

  const livePrice = Number(product.effective_price ?? product.price);
  const compareMrp = product.mrp
    ? Number(product.mrp)
    : livePrice < Number(product.price)
    ? Number(product.price)
    : 0;
  const offPct = discountPercent(livePrice, compareMrp);
  const priceLine =
    offPct > 0 ? `₹${livePrice} (${offPct}% OFF • MRP ₹${compareMrp})` : `₹${livePrice}`;

  const rasterImgs = (Array.isArray(product.images) ? product.images : []).filter(
    (u) => u && !/\.svg(\?|$)/i.test(u)
  );
  const firstRasterImage = rasterImgs[0] || '/media/social-share-hero.jpg?v=2';

  const title = `${product.name} — ${priceLine} | ${storeName}`;
  const shareText = `🌿 ${product.name} — ${priceLine} at ${storeName} (Live-Arrival Guarantee • Zero-Fee WhatsApp/UPI)`;

  return {
    url,
    livePrice,
    compareMrp,
    offPct,
    priceLine,
    firstRasterImage,
    title,
    shareText,
    whatsappUrl: `https://wa.me/?text=${encodeURIComponent(`${shareText}\n${url}`)}`,
    facebookUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(
      shareText
    )}`,
    xUrl: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`,
    redditUrl: `https://www.reddit.com/submit?url=${encodeURIComponent(url)}&title=${encodeURIComponent(
      `${product.name} — ${priceLine} (${storeName})`
    )}`,
  };
}
