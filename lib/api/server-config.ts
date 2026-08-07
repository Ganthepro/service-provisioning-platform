import "server-only";
import { FALLBACK_API_BASE_URL, type RuntimeConfig } from "./runtime-config";

/**
 * The one place `process.env` is read for browser-bound configuration.
 *
 * `server-only` makes importing this from a Client Component a build error,
 * which is the point: `API_BASE_URL` carries no `NEXT_PUBLIC_` prefix, so Next
 * never substitutes it and the Node process reads it for real, per request.
 * Change the Pod's environment, restart nothing, and the next page load picks
 * it up.
 */
export function serverRuntimeConfig(): RuntimeConfig {
  const configured =
    process.env.API_BASE_URL ??
    // Compatibility with an existing `.env.local`. This one *is* substituted
    // at build time, so it is a default baked into the image — setting it on a
    // Pod does nothing. Prefer `API_BASE_URL` everywhere.
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    FALLBACK_API_BASE_URL;

  // A trailing slash would produce `//jobs` once axios appends a path.
  return { apiBaseUrl: configured.replace(/\/+$/, "") };
}
