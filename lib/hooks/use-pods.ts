"use client";

import { useCallback, useEffect } from "react";
import type { ApiError } from "@/lib/api/client";
import type { Environment, Pod } from "@/lib/api/types";
import { idleOf } from "@/lib/store/entry";
import { podListChannel, podListKey, usePodStore } from "@/lib/store/pod.store";
import { EMPTY_LIST } from "./types";

export interface PodsResult {
  items: readonly Pod[];
  error: ApiError | undefined;
  isLoading: boolean;
  isRefreshing: boolean;
  isError: boolean;
  refetch: () => void;
}

/**
 * Pods for one microservice in one namespace. Pass `namespace: null` to skip
 * — the namespace picker is explicit in the UI (the microservice record
 * carries no environment field), so there is nothing to fetch until an
 * operator chooses one.
 */
export function usePodsForService(
  namespace: Environment | null,
  serviceName: string,
): PodsResult {
  const key =
    namespace === null ? null : podListKey({ namespace, serviceName });

  useEffect(() => {
    if (key === null) return;
    return podListChannel.subscribe(key);
  }, [key]);

  const entry = usePodStore((state) =>
    key === null ? idleOf<Pod[]>() : (state.lists[key] ?? idleOf<Pod[]>()),
  );

  const refetch = useCallback(() => {
    if (key !== null) void podListChannel.refetch(key);
  }, [key]);

  return {
    items: entry.data ?? (EMPTY_LIST as readonly Pod[]),
    error: entry.error,
    isLoading:
      key !== null && entry.data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    refetch,
  };
}
