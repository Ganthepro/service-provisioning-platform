"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type ParamValue = string | number | undefined;

/**
 * Writes list state back into the URL.
 *
 * Reading is deliberately *not* done here: the Server Component that owns the
 * route already has `searchParams` and passes the parsed filters in as props.
 * Keeping `useSearchParams` out of these components avoids its production-build
 * Suspense requirement across every list screen.
 */
export function useFilterNavigation<T extends object>(
  basePath: string,
  current: T,
  /** Params to carry through untouched, e.g. the dev list-state preview. */
  preserve: Record<string, ParamValue> = {},
) {
  const router = useRouter();

  // Both objects are rebuilt on every render, so identity is useless as a
  // dependency; their serialised contents are what actually change.
  const currentKey = JSON.stringify(current);
  const preserveKey = JSON.stringify(preserve);

  return useCallback(
    (patch: Partial<T> & { page?: number }) => {
      const next: Record<string, ParamValue> = {
        ...(JSON.parse(preserveKey) as Record<string, ParamValue>),
        ...(JSON.parse(currentKey) as Record<string, ParamValue>),
        ...patch,
      };

      // Any filter change resets to the first page; paging keeps its own value.
      if (!("page" in patch)) next.page = 1;

      const search = new URLSearchParams();
      for (const [key, value] of Object.entries(next)) {
        if (value === undefined || value === null || value === "") continue;
        // Defaults stay out of the URL so shared links read cleanly.
        if (key === "page" && Number(value) === 1) continue;
        if (key === "sort" && value === "-createdAt") continue;
        search.set(key, String(value));
      }

      const qs = search.toString();
      router.replace(`${basePath}${qs ? `?${qs}` : ""}` as Route, {
        scroll: false,
      });
    },
    [basePath, router, currentKey, preserveKey],
  );
}

/**
 * Local input state that pushes to the URL after a pause, so typing in a
 * search field does not fire a navigation per keystroke.
 */
export function useDebouncedValue(
  initial: string,
  commit: (value: string) => void,
  delay = 300,
) {
  const [value, setValue] = useState(initial);
  const [lastInitial, setLastInitial] = useState(initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Adopt server-driven changes (back/forward, a cleared filter) by adjusting
  // state during render — the supported alternative to a reset effect.
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setValue(initial);
  }

  const onChange = useCallback(
    (next: string) => {
      setValue(next);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => commit(next), delay);
    },
    [commit, delay],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return [value, onChange] as const;
}
