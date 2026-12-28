const PLACEHOLDER_API_BASE_VALUES = new Set([
  'MY_API_BASE_URL',
  'YOUR_API_BASE_URL',
  'https://example.com_PLACEHOLDER',
]);

export const STANDALONE_BACKEND_UNCONFIGURED_MESSAGE =
  'No backend API URL is configured in this packaged Android app (VITE_API_BASE_URL is unset). Server-backed Gemini AI, FFmpeg video rendering, and permanent account deletion require a deployed HTTPS backend.';

export const HTML_FALLBACK_API_ERROR_MESSAGE =
  'The requested API endpoint returned an HTML page instead of JSON. This happens when no backend server is running at the current origin or VITE_API_BASE_URL is not configured.';

export const OFFLINE_BACKEND_ERROR_MESSAGE =
  'You appear to be offline. Cloud sync, Gemini AI, and server rendering are unavailable until connectivity returns. Local Guest Mode features remain available.';

/**
 * Validates and normalizes an optional API base URL (e.g. from VITE_API_BASE_URL).
 * Returns an empty string when unset, placeholder, or invalid so web/dev
 * builds continue using relative `/api/*` requests seamlessly.
 */
export function normalizeApiBaseUrl(raw?: string | null): string {
  const trimmed = (raw ?? '').trim();
  if (
    !trimmed ||
    PLACEHOLDER_API_BASE_VALUES.has(trimmed) ||
    trimmed.includes('<') ||
    trimmed.includes('>')
  ) {
    return '';
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath === '/' ? '' : cleanPath}`;
  } catch {
    return '';
  }
}

export function getApiBaseUrl(overrideBaseUrl?: string): string {
  const raw =
    overrideBaseUrl !== undefined
      ? overrideBaseUrl
      : (import.meta.env.VITE_API_BASE_URL ?? '');
  return normalizeApiBaseUrl(raw);
}

/**
 * Resolves a relative backend path (e.g. `/api/ai/chat`) against `VITE_API_BASE_URL`
 * when configured (for packaged Capacitor Android builds), or returns the
 * normalized relative path when running on web/dev.
 */
export function resolveApiUrl(path: string, overrideBaseUrl?: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = getApiBaseUrl(overrideBaseUrl);
  if (!baseUrl) {
    return normalizedPath;
  }
  return `${baseUrl}${normalizedPath}`;
}

/**
 * Detects whether the app is running inside a packaged Capacitor native shell
 * (Android/iOS) rather than a regular web browser tab or dev server.
 */
export function isCapacitorNativePlatform(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
    };
  };
  if (typeof win.Capacitor?.isNativePlatform === 'function') {
    return Boolean(win.Capacitor.isNativePlatform());
  }
  if (typeof win.Capacitor?.getPlatform === 'function') {
    const platform = win.Capacitor.getPlatform();
    return platform === 'android' || platform === 'ios';
  }
  if (window.location?.protocol === 'capacitor:') {
    return true;
  }
  return false;
}

/**
 * Returns true when running in a packaged native app without an explicit
 * `VITE_API_BASE_URL`. In that mode relative `/api/*` requests would hit
 * Capacitor's local asset server (`html5mode: true`) and return `index.html`.
 */
export function isNativeBackendUnconfigured(overrideBaseUrl?: string): boolean {
  return isCapacitorNativePlatform() && !getApiBaseUrl(overrideBaseUrl);
}

/**
 * Detects when an API response returned HTML (e.g. SPA `index.html` fallback)
 * instead of the expected JSON payload.
 */
export function isHtmlFallbackResponse(res: Pick<Response, 'headers'>): boolean {
  const contentType = (res.headers?.get?.('content-type') || '').toLowerCase();
  return contentType.includes('text/html') || contentType.includes('application/xhtml+xml');
}

/**
 * Safely parses a JSON API response while explicitly rejecting HTML fallbacks
 * so `index.html` responses are never misinterpreted as successful API payloads.
 */
export async function parseJsonApiResponse<T>(
  res: Response,
  fallbackMessage = HTML_FALLBACK_API_ERROR_MESSAGE
): Promise<T> {
  if (isHtmlFallbackResponse(res)) {
    throw new Error(fallbackMessage);
  }
  const text = await res.text();
  if (/^\s*<!doctype\s+html/i.test(text) || /^\s*<html[\s>]/i.test(text)) {
    throw new Error(fallbackMessage);
  }
  if (!text.trim()) {
    throw new Error('Server returned an empty response instead of JSON.');
  }
  return JSON.parse(text) as T;
}
