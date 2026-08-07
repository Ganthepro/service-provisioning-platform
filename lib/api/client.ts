import axios, { AxiosError, CanceledError, type AxiosInstance } from "axios";
import { apiBaseUrl } from "./runtime-config";
import type { ErrorResponse } from "./types";

/**
 * The one HTTP path every screen goes through.
 *
 * CORS is open on the provisioning API (`access-control-allow-origin: *` for
 * GET/POST/PATCH/DELETE/PUT), so the browser still calls it directly — no
 * proxy. What changed is *where the URL comes from*: the Node server reads
 * `API_BASE_URL` from its environment on each request and injects it into the
 * HTML, and `apiBaseUrl()` reads it back here.
 *
 * It is resolved in a request interceptor rather than passed as `baseURL` at
 * creation, because this module is evaluated when its chunk loads — possibly
 * before the injected global exists. Resolving per request removes the
 * ordering question entirely.
 */

/**
 * A failed request, with `message` always normalised to a list of lines.
 *
 * This shape is the seam the whole UI is built on — `ValidationSummary`,
 * `ErrorState` and `toMessages` all consume it — so it is deliberately
 * unchanged from the fetch-based implementation it replaced.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly messages: string[];
  readonly path: string;

  constructor(statusCode: number, messages: string[], path: string) {
    super(messages[0] ?? `Request failed with status ${statusCode}`);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.messages = messages;
    this.path = path;
  }

  /**
   * True for per-field validation failures only.
   *
   * 422 is deliberately excluded: this API uses it for a malformed path param
   * ("Invalid ObjectId"), which no form field can fix.
   */
  get isValidation(): boolean {
    return this.statusCode === 400;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * A cancelled request is not a failure — it must reach the caller untranslated
 * so an aborted refetch never paints an error state.
 */
export function isCanceled(error: unknown): boolean {
  return (
    error instanceof CanceledError ||
    axios.isCancel(error) ||
    (error instanceof DOMException && error.name === "AbortError")
  );
}

const paramsSerializer = {
  // Empty values are dropped rather than sent, so `?status=` never ships.
  serialize: (params: Record<string, unknown>) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") continue;
      search.set(key, String(value));
    }
    return search.toString();
  },
};

/**
 * Every rejection becomes an `ApiError`, whichever instance produced it.
 *
 * `unreachable` is the first line shown when no response arrived at all, so
 * each instance can name the thing that did not answer.
 */
function translateErrors(instance: AxiosInstance, unreachable: string) {
  instance.interceptors.response.use(
    (response) => response,
    (error: unknown) => {
      if (isCanceled(error)) return Promise.reject(error);

      const axiosError = error as AxiosError<Partial<ErrorResponse>>;
      const path = axiosError.config?.url ?? "";

      if (axiosError.response) {
        const body = axiosError.response.data;
        const raw = body?.message;
        // class-validator sends an array when several fields fail at once, and
        // often more than one message for the same field.
        const messages =
          Array.isArray(raw) && raw.length > 0
            ? raw
            : typeof raw === "string" && raw
              ? [raw]
              : [
                  axiosError.response.statusText ||
                    "The request could not be completed.",
                ];

        return Promise.reject(
          new ApiError(
            body?.statusCode ?? axiosError.response.status,
            messages,
            body?.path ?? path,
          ),
        );
      }

      // No response at all: network down, DNS, a CORS preflight rejection, or
      // the timeout above. They are indistinguishable here except by `code`.
      return Promise.reject(
        new ApiError(
          502,
          [
            unreachable,
            axiosError.code === "ECONNABORTED"
              ? "The request timed out."
              : (axiosError.message ??
                "The request failed before a response was received."),
          ],
          path,
        ),
      );
    },
  );
  return instance;
}

export const http = translateErrors(
  axios.create({
    timeout: 15_000,
    headers: { Accept: "application/json" },
    paramsSerializer,
  }),
  "Could not reach the provisioning API.",
);

http.interceptors.request.use((config) => {
  config.baseURL = apiBaseUrl();
  return config;
});

/**
 * This app's own Route Handlers, on the same origin.
 *
 * Used for exactly one thing: the GHCR tag lookup, which needs a GitHub token.
 * A `NEXT_PUBLIC_` token would ship to every browser that loads the console, so
 * that request has to be made by the server — see `app/api/ghcr/versions`.
 *
 * The relative `baseURL` only resolves in a browser, which is fine: these calls
 * come from a channel, and channels never run during SSR.
 */
export const internalHttp = translateErrors(
  axios.create({
    baseURL: "/api",
    timeout: 20_000,
    headers: { Accept: "application/json" },
    paramsSerializer,
  }),
  "Could not reach the console's own API route.",
);
