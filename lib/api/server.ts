import { isApiError } from "./client";

/**
 * Server-side prefetch used by the RSC route shells.
 *
 * A failure here is never fatal: the payload is handed to the client component
 * as `initialData`, and if the server could not reach the API the client
 * simply fetches for itself and renders the same error card. That keeps a
 * flaky prefetch from blanking a route.
 */
export interface SerializedApiError {
  status: number;
  messages: string[];
  path: string;
}

export interface Prefetched<T> {
  data?: T;
  error?: SerializedApiError;
}

export async function prefetch<T>(fn: () => Promise<T>): Promise<Prefetched<T>> {
  try {
    return { data: await fn() };
  } catch (error) {
    if (isApiError(error)) {
      return {
        error: {
          status: error.statusCode,
          messages: error.messages,
          path: error.path,
        },
      };
    }
    return {
      error: {
        status: 500,
        messages: [
          error instanceof Error
            ? error.message
            : "The request could not be completed.",
        ],
        path: "",
      },
    };
  }
}
