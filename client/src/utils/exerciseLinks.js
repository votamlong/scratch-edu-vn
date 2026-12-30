import { isStaticMode } from '../api/client.js';

/**
 * Build shareable Student Practice Lab links for ScratchEdu VN.
 * Automatically formats URLs for HashRouter (Cloudflare Workers / GitHub Pages) or BrowserRouter (localhost).
 */
export function buildScratchExerciseLinks(slug) {
  const safeSlug = encodeURIComponent(String(slug || '').trim());
  const route = `/thuc-hanh/${safeSlug}`;
  const hashRouter = isStaticMode();
  if (typeof window === 'undefined') {
    const rel = hashRouter ? `#${route}` : route;
    return { route, url: rel };
  }
  const basePath =
    window.location.pathname === '/' ? '/' : `${window.location.pathname.replace(/\/$/, '')}/`;
  const url = hashRouter
    ? `${window.location.origin}${basePath}#${route}`
    : `${window.location.origin}${route}`;
  return { route, url };
}

/**
 * Detect whether a Scratch exercise was authored by a teacher manually or via Gemini AI.
 */
export function isScratchCustomExercise(ex) {
  if (!ex) return false;
  const slug = String(ex.slug || '');
  return (
    Boolean(ex.createdByAi) ||
    slug.startsWith('ai-') ||
    Number(ex.order_index) >= 90 ||
    Number(ex.id) > 100
  );
}

/**
 * Copy link text to clipboard with legacy textarea fallback.
 */
export async function copyTextToClipboard(text) {
  const str = String(text || '');
  if (!str) return false;
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(str);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    if (typeof document !== 'undefined') {
      const el = document.createElement('textarea');
      el.value = str;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.left = '-9999px';
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(el);
      return ok;
    }
  } catch {
    return false;
  }
  return false;
}
