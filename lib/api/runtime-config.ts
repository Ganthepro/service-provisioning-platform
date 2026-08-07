/**
 * Configuration the server hands to the browser at request time.
 *
 * The problem this solves: `NEXT_PUBLIC_*` variables are substituted into the
 * bundle during `next build`, so their values are fixed when the image is
 * built and a Pod's environment cannot change them. Everything here is read
 * from `process.env` by the Node server on each request and serialised into the
 * HTML, so one image runs against any environment.
 *
 * This module is imported by client code. The `process.env` read lives in
 * `lib/api/server-config.ts`, which is `server-only`, so a non-prefixed
 * variable can never end up in the bundle.
 */

export interface RuntimeConfig {
  /** Where the browser sends provisioning API requests. CORS is open on it. */
  apiBaseUrl: string;
}

/** The global the root layout writes and the browser reads. */
export const RUNTIME_CONFIG_KEY = "__PROVISIONING_CONSOLE_CONFIG__";

/** Only used if the injected config is somehow missing — see below. */
export const FALLBACK_API_BASE_URL = "http://localhost:8000/api";

/**
 * The API base URL, in the browser.
 *
 * Read lazily, per request, rather than captured at module scope: the inline
 * script that defines the global runs before the bundle, but resolving late
 * means that ordering is not something anyone has to keep true.
 *
 * On the server this returns the fallback, which is safe because nothing
 * fetches during SSR — every request originates from a channel, and channels
 * only run in effects. Server components that need the value import
 * `serverRuntimeConfig()` instead.
 */
export function apiBaseUrl(): string {
  if (typeof window === "undefined") return FALLBACK_API_BASE_URL;
  const injected = (
    window as unknown as Record<string, RuntimeConfig | undefined>
  )[RUNTIME_CONFIG_KEY];
  return injected?.apiBaseUrl ?? FALLBACK_API_BASE_URL;
}
