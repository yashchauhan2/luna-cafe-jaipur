function getApiBaseUrl() {
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (typeof window !== 'undefined') {
    const isEnvLocalhost = !envUrl || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(envUrl);
    if (isEnvLocalhost) {
      return `${window.location.protocol}//${window.location.hostname}:3005`;
    }
  }
  return envUrl || 'http://127.0.0.1:3005';
}

const API_BASE_URL = getApiBaseUrl();

export const API_ENDPOINTS = {
  MENU: `${API_BASE_URL}/api/menu`,
  STATUS: `${API_BASE_URL}/api/status`,
  ORDERS: `${API_BASE_URL}/api/orders`,
  TABLES: `${API_BASE_URL}/api/tables`,
  PAYMENT: `${API_BASE_URL}/api/payment`,
  AUTH: `${API_BASE_URL}/api/auth`,
  CONFIG: `${API_BASE_URL}/api/config`,
};

export function resolveImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (url.startsWith('/uploads/')) return `${API_BASE_URL}${url}`;
  return url;
}

const ADMIN_TOKEN_KEY = 'luna_admin_token';

export const getAdminToken = () => (typeof window !== 'undefined' ? localStorage.getItem(ADMIN_TOKEN_KEY) : null);
export const setAdminToken = (token) => localStorage.setItem(ADMIN_TOKEN_KEY, token);
export const clearAdminToken = () => localStorage.removeItem(ADMIN_TOKEN_KEY);

/**
 * fetch() that attaches the staff login token. Use for every staff-only request.
 */
export function adminFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getAdminToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  return fetch(url, { ...options, headers });
}

export async function fetchApi(endpoint, options = {}) {
  try {
    const response = await fetch(endpoint, options);
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API Error: ${response.status} ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Fetch error for ${endpoint}:`, error);
    throw error;
  }
}

export default API_BASE_URL;
