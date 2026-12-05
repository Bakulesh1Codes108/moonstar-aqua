const JOINED_KEY = 'moonstar_wa_community_joined_v1';
const DISMISS_AT_KEY = 'moonstar_wa_community_dismissed_at_v3';
const DISMISS_COUNT_KEY = 'moonstar_wa_community_dismiss_count_v3';
const VISIT_START_KEY = 'moonstar_visit_started_at_v1';
const VISITOR_KEY = 'moonstar_visitor_id_v1';
const ACCOUNT_TOKEN_KEY = 'moonstar_reviewer_token_v1';
const ADDRESS_KEY = 'lotus_aquascapers_saved_address_v1';

export const COMMUNITY_MIN_VISIT_MS = 3 * 60 * 1000; // Wait 3 mins from landing before 1st pop
export const COMMUNITY_COOLDOWN_MS = 15 * 60 * 1000; // 15-min break after 1st cancel
export const COMMUNITY_MAX_DISMISSALS = 2; // After 2 cancels, never show again for the visit

export function getVisitStartTime() {
  let started = Number(sessionStorage.getItem(VISIT_START_KEY) || 0);
  if (!started) {
    started = Date.now();
    sessionStorage.setItem(VISIT_START_KEY, String(started));
  }
  return started;
}

export function getVisitWaitRemainingMs() {
  const started = getVisitStartTime();
  return Math.max(0, started + COMMUNITY_MIN_VISIT_MS - Date.now());
}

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

export function getDismissCount() {
  return Number(sessionStorage.getItem(DISMISS_COUNT_KEY) || 0);
}

export function getCommunityDismissRemainingMs() {
  const dismissedAt = Number(sessionStorage.getItem(DISMISS_AT_KEY) || 0);
  if (!dismissedAt) return 0;
  return Math.max(0, dismissedAt + COMMUNITY_COOLDOWN_MS - Date.now());
}

export function trackCommunityEvent(eventType, pagePath = '/') {
  if (eventType === 'JOINED') {
    localStorage.setItem(JOINED_KEY, '1');
    sessionStorage.removeItem(DISMISS_AT_KEY);
  } else if (eventType === 'DISMISSED') {
    const nextCount = getDismissCount() + 1;
    sessionStorage.setItem(DISMISS_COUNT_KEY, String(nextCount));
    sessionStorage.setItem(DISMISS_AT_KEY, String(Date.now()));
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
