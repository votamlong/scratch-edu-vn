import { staticApiRequest } from './staticStore.js';

const TOKEN_KEY = 'scratch_edu_token';

export function isStaticMode() {
  if (import.meta.env.VITE_STATIC_MODE === 'true' || import.meta.env.VITE_CF_PAGES === 'true') {
    return true;
  }
  if (typeof window !== 'undefined') {
    const h = window.location.hostname;
    if (h.endsWith('github.io') || h.endsWith('pages.dev') || h.endsWith('workers.dev')) {
      return true;
    }
  }
  return false;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();

  if (isStaticMode()) {
    return staticApiRequest(path, options, token);
  }

  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    ...options,
    headers
  });

  if (!res.ok) {
    let errMsg = `Lỗi kết nối (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) errMsg = data.error;
    } catch {
      // ignore non-json
    }
    throw new Error(errMsg);
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return res.json();
  }
  return res;
}

export async function exportCsvBlob(gradeFilter = 'all') {
  const token = getStoredToken();
  if (isStaticMode()) {
    return staticApiRequest(`/api/teacher/export-csv?grade=${gradeFilter}`, { method: 'GET' }, token);
  }
  const res = await fetch(`/api/teacher/export-csv?grade=${gradeFilter}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.blob();
}
