import { useEffect } from 'react';

function upsertMeta(attrName, attrValue, content) {
  if (!content) return;
  let tag = document.head.querySelector(`meta[${attrName}="${attrValue}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', String(content));
}

export default function SeoHead({ title, description, canonicalPath = '/', imageUrl = '', jsonLd = null }) {
  useEffect(() => {
    if (title) document.title = title;
    if (description) {
      upsertMeta('name', 'description', description);
      upsertMeta('property', 'og:description', description);
      upsertMeta('name', 'twitter:description', description);
    }
    if (title) {
      upsertMeta('property', 'og:title', title);
      upsertMeta('name', 'twitter:title', title);
    }

    const origin = window.location.origin;
    const url = `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
    const resolvedImg = imageUrl
      ? imageUrl.startsWith('http')
        ? imageUrl
        : `${origin}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`
      : `${origin}/media/social-share-hero.jpg?v=2`;
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:image', resolvedImg);
    upsertMeta('property', 'og:image:secure_url', resolvedImg);
    upsertMeta('name', 'twitter:image', resolvedImg);
    if (title) upsertMeta('name', 'twitter:image:alt', title);

    let canon = document.head.querySelector('link[rel="canonical"]');
    if (!canon) {
      canon = document.createElement('link');
      canon.setAttribute('rel', 'canonical');
      document.head.appendChild(canon);
    }
    canon.setAttribute('href', url);

    const scriptId = 'moonstar-dynamic-jsonld';
    let scriptEl = document.getElementById(scriptId);
    if (jsonLd) {
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = scriptId;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify(jsonLd);
    } else if (scriptEl) {
      scriptEl.remove();
    }
  }, [title, description, canonicalPath, jsonLd]);

  return null;
}
