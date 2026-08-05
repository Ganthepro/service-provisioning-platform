import type { ApiErrorBody } from "./types";

/**
 * The one HTTP path every screen goes through.
 *
 * Today `NEXT_PUBLIC_API_BASE_URL` points at the mock Route Handlers under
 * `app/api/(mock)`; pointing it at the real NestJS service is the whole of
 * "API integration" as far as the UI is concerned.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/** A failed request, with `message` always normalised to a list of lines. */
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

  /** True when the failure is per-field validation rather than a hard error. */
  get isValidation(): boolean {
    return this.statusCode === 400 || this.statusCode === 422;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export type QueryValue = string | number | boolean | null | undefined;

/** Drop empty values so `?status=` never reaches the server. */
export function buildQueryString(
  params: Record<string, QueryValue> = {},
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
}

function resolveUrl(path: string, query?: Record<string, QueryValue>): string {
  const base = API_BASE_URL.replace(/\/$/, "");
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;

  // Relative bases only work in the browser; on the server, resolve against
  // the app's own origin so RSC prefetches can reach the mock handlers.
  if (url.startsWith("/") && typeof window === "undefined") {
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ??
      `http://localhost:${process.env.PORT ?? 3000}`;
    return `${origin}${url}${buildQueryString(query)}`;
  }

  return `${url}${buildQueryString(query)}`;
}

async function toApiError(
  response: Response,
  fallbackPath: string,
): Promise<ApiError> {
  let body: Partial<ApiErrorBody> | null = null;
  try {
    body = (await response.json()) as Partial<ApiErrorBody>;
  } catch {
    // Non-JSON error body (gateway, proxy, offline) — fall through.
  }

  const raw = body?.message;
  const messages =
    Array.isArray(raw) && raw.length > 0
      ? raw
      : typeof raw === "string" && raw
        ? [raw]
        : [response.statusText || "The request could not be completed."];

  return new ApiError(
    body?.statusCode ?? response.status,
    messages,
    body?.path ?? fallbackPath,
  );
}

export async function apiFetch<T>(
  path: string,
  { method = "GET", body, query, signal }: RequestOptions = {},
): Promise<T> {
  const url = resolveUrl(path, query);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      signal,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch (cause) {
    // Network-level failure: surface it in the same shape as an API error so
    // there is exactly one error-rendering path in the UI.
    throw new ApiError(
      502,
      [
        "Could not reach the provisioning API.",
        cause instanceof Error
          ? cause.message
          : "The request failed before a response was received.",
      ],
      path,
    );
  }

  if (!response.ok) throw await toApiError(response, path);

  // 204 No Content — every DELETE in this API.
  if (response.status === 204) return undefined as T;

  return (await response.json()) as T;
}
