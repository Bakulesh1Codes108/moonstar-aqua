const JOINED_KEY = 'moonstar_wa_community_joined_v1';
const DISMISS_KEY = 'moonstar_wa_community_dismissed_at_v2';
const LEGACY_DISMISS_KEY = 'moonstar_wa_community_dismissed_until';
const VISITOR_KEY = 'moonstar_visitor_id_v1';
const ACCOUNT_TOKEN_KEY = 'moonstar_reviewer_token_v1';
const ADDRESS_KEY = 'lotus_aquascapers_saved_address_v1';

export const COMMUNITY_COOLDOWN_MS = 15 * 60 * 1000;

export function getVisitorId() {
  let id = localStorage.getItem(VISITOR_KEY);
  if (!id) {
    id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(VISITOR_KEY, id);
  }
  return id;
}

export function getSavedCustomerMeta() {
  try {
    const raw = localStorage.getItem(ADDRESS_KEY);
    const saved = raw ? JSON.parse(raw) : {};
    return {
      name: saved.customer_name || '',
      phone: saved.customer_phone || localStorage.getItem('lotus_verified_phone_v1') || '',
      email: saved.customer_email || '',
    };
  } catch {
    return { name: '', phone: '', email: '' };
  }
}

export function hasJoinedCommunity() {
  return localStorage.getItem(JOINED_KEY) === '1';
}

export function getCommunityDismissRemainingMs() {
  localStorage.removeItem(LEGACY_DISMISS_KEY);
  const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
  if (!dismissedAt) return 0;
  return Math.max(0, dismissedAt + COMMUNITY_COOLDOWN_MS - Date.now());
}

export function trackCommunityEvent(eventType, pagePath = '/') {
  if (eventType === 'JOINED') {
    localStorage.setItem(JOINED_KEY, '1');
    localStorage.removeItem(DISMISS_KEY);
  } else if (eventType === 'DISMISSED') {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  }
  const token = localStorage.getItem(ACCOUNT_TOKEN_KEY) || '';
  const meta = getSavedCustomerMeta();
  fetch('/api/community/track', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-account-token': token } : {}),
    },
    body: JSON.stringify({
      visitor_id: getVisitorId(),
      event_type: eventType,
      page_path: pagePath,
      ...meta,
    }),
  }).catch(() => {});
}
