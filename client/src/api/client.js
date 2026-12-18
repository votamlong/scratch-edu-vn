import { staticApiRequest } from './staticStore.js';

const TOKEN_KEY = 'scratch_edu_token';
const CLOUD_WORKER_URL = 'https://scratch-edu-vn.votamlong.workers.dev';

export function detectStaticHost() {
  if (typeof window === 'undefined') return false;
  if (import.meta.env.VITE_STATIC_MODE === 'true' || import.meta.env.VITE_CF_PAGES === 'true') {
    return true;
  }
  const host = window.location.hostname || '';
  if (host.endsWith('.github.io') || host.endsWith('.pages.dev') || host.endsWith('.workers.dev')) {
    return true;
  }
  return false;
}

export const IS_STATIC_HOST = detectStaticHost();

let backendState = {
  initialized: !IS_STATIC_HOST,
  liveDb: !IS_STATIC_HOST,
  mode: IS_STATIC_HOST ? 'checking' : 'local-sqlite',
  repo: null,
  apiBase: ''
};
let initPromise = null;

export async function initBackendMode() {
  if (!IS_STATIC_HOST) {
    backendState = { initialized: true, liveDb: true, mode: 'local-sqlite', repo: null, apiBase: '' };
    return backendState;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const host = typeof window !== 'undefined' ? window.location.hostname || '' : '';
    const candidates = host.endsWith('.github.io') ? [CLOUD_WORKER_URL] : [''];

    for (const base of candidates) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 3000);
        const res = await fetch(`${base}/api/health`, { signal: ctrl.signal });
        clearTimeout(t);
        if (res.ok) {
          const data = await res.json();
          if (data?.liveDb) {
            backendState = {
              initialized: true,
              liveDb: true,
              mode: data.mode || 'cloudflare-d1',
              repo: data.repo || null,
              apiBase: base
            };
            return backendState;
          }
          backendState = {
            initialized: true,
            liveDb: false,
            mode: 'static-fallback',
            repo: null,
            apiBase: base
          };
          return backendState;
        }
      } catch {
        // fallback to staticStore
      }
    }

    backendState = {
      initialized: true,
      liveDb: false,
      mode: host.endsWith('.github.io') ? 'github-pages-static' : 'static-fallback',
      repo: null,
      apiBase: ''
    };
    return backendState;
  })();

  return initPromise;
}

export function getBackendState() {
  return backendState;
}

export function isStaticMode() {
  return !backendState.liveDb;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  await initBackendMode();
  const token = getStoredToken();

  if (isStaticMode()) {
    return staticApiRequest(path, options, token);
  }

  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData) && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${backendState.apiBase}${path}`, {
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
    const data = await res.json();
    if (backendState.apiBase && path.startsWith('/api/materials') && Array.isArray(data?.materials)) {
      data.materials = data.materials.map((m) => ({
        ...m,
        file_path: m.file_path?.startsWith('/') ? `${backendState.apiBase}${m.file_path}` : m.file_path
      }));
    }
    return data;
  }
  return res;
}

export async function exportCsvBlob(gradeFilter = 'all') {
  await initBackendMode();
  const token = getStoredToken();
  if (isStaticMode()) {
    return staticApiRequest(`/api/teacher/export-csv?grade=${gradeFilter}`, { method: 'GET' }, token);
  }
  const res = await fetch(`${backendState.apiBase}/api/teacher/export-csv?grade=${gradeFilter}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.blob();
}
