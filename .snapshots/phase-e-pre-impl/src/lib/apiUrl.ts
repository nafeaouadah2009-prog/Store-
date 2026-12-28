const PLACEHOLDER_API_BASE_VALUES = new Set([
  'MY_API_BASE_URL',
  'YOUR_API_BASE_URL',
  'https://example.com_PLACEHOLDER',
]);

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
