import type { ApiError } from "@/lib/api/client";
import type { PageMeta } from "@/lib/api/types";

/** What every data hook returns. */
export interface Async<T> {
  data: T | undefined;
  error: ApiError | undefined;
  /** No data on screen yet — first load, or the hook is skipped. */
  isLoading: boolean;
  /** Refreshing in the background with data already on screen. */
  isRefreshing: boolean;
  isError: boolean;
  updatedAt: number;
  refetch: () => void;
}

export interface AsyncList<T> extends Async<{ data: T[]; meta: PageMeta }> {
  items: readonly T[];
  meta: PageMeta | undefined;
}

/** Frozen so selectors and hook bodies never hand React a fresh array. */
export const EMPTY_LIST: readonly never[] = Object.freeze([]);
