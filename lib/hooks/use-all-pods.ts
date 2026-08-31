"use client";

import { useEffect, useRef, useState } from "react";
import { isCanceled, type ApiError } from "@/lib/api/client";
import { podsApi } from "@/lib/api/resources";
import type { Environment, Pod } from "@/lib/api/types";

export interface AllPodsResult {
  items: Pod[];
  isLoading: boolean;
  isLoadingMore: boolean;
  isError: boolean;
  error: ApiError | undefined;
  hasMore: boolean;
  loadMore: () => void;
  refetch: () => void;
}

const PAGE_LIMIT = 100;

type Status = "idle" | "loading" | "loading-more" | "success" | "error";

/**
 * Every pod in one namespace, walked page-by-page on demand via `loadMore` —
 * lives outside the channel/store system on purpose: accumulate-and-append
 * with an explicit `continue` cursor is a different access pattern than the
 * channel's single-value-per-key cache (same reasoning that put
 * `usePodLogs` outside it too).
 *
 * Pass `namespace: null` to skip — the namespace picker is explicit in the
 * UI, so there is nothing to fetch until an operator chooses one.
 */
export function useAllPods(namespace: Environment | null): AllPodsResult {
  const [items, setItems] = useState<Pod[]>([]);
  const [cursor, setCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState(false);
  const [status, setStatus] = useState<Status>(
    namespace ? "loading" : "idle",
  );
  const [error, setError] = useState<ApiError | undefined>(undefined);
  const [trackedNamespace, setTrackedNamespace] = useState(namespace);
  const [generation, setGeneration] = useState(0);

  // Reset synchronously during render when the namespace changes — the
  // React-documented "adjusting state when a prop changes" pattern, the same
  // shape `usePodLogs` uses for its `trackedKey`. This is deliberately
  // outside the effect below, so that effect's only setState calls are the
  // ones inside its own promise callbacks (this repo's ESLint enforces
  // `react-hooks/set-state-in-effect`, with no `eslint-disable` anywhere).
  if (namespace !== trackedNamespace) {
    setTrackedNamespace(namespace);
    setItems([]);
    setCursor(undefined);
    setHasMore(false);
    setStatus(namespace ? "loading" : "idle");
    setError(undefined);
  }

  // Fetches page one whenever `namespace` changes (via the reset above) or
  // `refetch()` bumps `generation`.
  useEffect(() => {
    if (!namespace) return;
    const controller = new AbortController();

    podsApi
      .list({ namespace, limit: PAGE_LIMIT }, { signal: controller.signal })
      .then((page) => {
        setItems(page.data);
        setCursor(page.meta.continue);
        setHasMore(page.meta.hasMore && Boolean(page.meta.continue));
        setStatus("success");
        setError(undefined);
      })
      .catch((err: unknown) => {
        if (isCanceled(err)) return;
        setStatus("error");
        setError(err as ApiError);
      });

    return () => controller.abort();
    // `generation` isn't read in the body — it's here purely so `refetch()`
    // (which bumps it) re-runs this effect with the same `namespace`.
  }, [namespace, generation]);

  // Cancels a load-more request still in flight when the namespace changes
  // (or the hook unmounts) — otherwise a stale page could land after the
  // reset above and append pods from the wrong namespace onto the list.
  const loadMoreControllerRef = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => {
      loadMoreControllerRef.current?.abort();
      loadMoreControllerRef.current = null;
    };
  }, [namespace]);

  const loadMore = () => {
    if (!namespace || !cursor || status === "loading-more") return;
    setStatus("loading-more");
    const controller = new AbortController();
    loadMoreControllerRef.current = controller;

    podsApi
      .list(
        { namespace, limit: PAGE_LIMIT, continue: cursor },
        { signal: controller.signal },
      )
      .then((page) => {
        setItems((prev) => [...prev, ...page.data]);
        setCursor(page.meta.continue);
        setHasMore(page.meta.hasMore && Boolean(page.meta.continue));
        setStatus("success");
      })
      .catch((err: unknown) => {
        if (isCanceled(err)) return;
        setStatus("error");
        setError(err as ApiError);
      });
  };

  const refetch = () => setGeneration((g) => g + 1);

  return {
    items,
    isLoading: status === "loading",
    isLoadingMore: status === "loading-more",
    isError: status === "error",
    error,
    hasMore,
    loadMore,
    refetch,
  };
}
