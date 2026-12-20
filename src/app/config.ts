interface AppConfig {
  apiBaseUrl?: string;
}

declare global {
  interface Window {
    __APP_CONFIG__?: AppConfig;
  }
}

const DEFAULT_API_BASE_URL = 'http://localhost:8080/api/v1';

/**
 * Runtime configuration: `public/config.js` (or the Docker entrypoint) can set
 * `window.__APP_CONFIG__.apiBaseUrl` without rebuilding the app.
 */
export const API_BASE_URL: string = window.__APP_CONFIG__?.apiBaseUrl ?? DEFAULT_API_BASE_URL;

export function apiUrl(path: string): string {
  return API_BASE_URL + path;
}

export const TOKEN_KEY = 'family-tree-app-token';
/** Legacy cache of the signed-in user; only removed, never written anymore. */
export const USER_KEY = 'family-tree-app-user';
export const LANG_KEY = 'family-tree-app-lang';
export const CONSENT_KEY = 'family-tree-app-consent';
