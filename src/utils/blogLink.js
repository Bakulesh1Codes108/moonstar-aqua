export const DEFAULT_COMMUNITY_BLOG_URL = 'https://bakulesh1codes108.github.io/Blogina/';

/**
 * Builds the external Blogina community blog join URL, passing the current
 * store origin (and signed-in profile display name if available).
 */
export function buildExternalBlogUrl(rawUrl, account = null) {
  const target = String(rawUrl || '').trim();
  if (!target) return '';
  try {
    const parsed = new URL(target);
    if (typeof window !== 'undefined' && window.location?.origin && !parsed.searchParams.has('store')) {
      parsed.searchParams.set('store', window.location.origin);
    }
    if (account?.name && !parsed.searchParams.has('member')) {
      parsed.searchParams.set('member', account.name);
      if (account.auth_provider) {
        parsed.searchParams.set('verified_via', account.auth_provider);
      }
    }
    return parsed.toString();
  } catch {
    return target;
  }
}
