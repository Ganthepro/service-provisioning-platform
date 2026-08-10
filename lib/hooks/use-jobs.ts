"use client";

import { useCallback, useEffect } from "react";
import type {
  JobListQuery,
  JobSummary,
  JobView,
  Paginated,
} from "@/lib/api/types";
import { isPollable } from "@/lib/design/status";
import { idleOf } from "@/lib/store/entry";
import {
  jobDetailChannel,
  jobListChannel,
  jobListKey,
  jobLookupChannel,
  useJobStore,
} from "@/lib/store/job.store";
import { EMPTY_LIST, type Async, type AsyncList } from "./types";

export interface JobsResult extends AsyncList<JobSummary> {
  /** Rows still worth polling — drives the poll indicator. */
  pollingCount: number;
}

/**
 * A page of jobs, polled while any row is still plausibly awaiting Jenkins.
 *
 * Pass `null` to skip — `/microservices/[id]` needs the service *name* before
 * it can ask for that service's history, since `?service=<id>` matches nothing.
 * Pass `poll: false` for sidebar counts and other lookups that should never
 * start a timer.
 */
export function useJobs(
  query: JobListQuery | null,
  { poll = true }: { poll?: boolean } = {},
): JobsResult {
  const key = query === null ? null : jobListKey(query);
  const channel = poll ? jobListChannel : jobLookupChannel;

  useEffect(() => {
    if (key === null) return;
    return channel.subscribe(key);
  }, [key, channel]);

  const entry = useJobStore((state) =>
    key === null
      ? idleOf<Paginated<JobSummary>>()
      : (state.lists[key] ?? idleOf<Paginated<JobSummary>>()),
  );

  const refetch = useCallback(() => {
    if (key !== null) void channel.refetch(key);
  }, [key, channel]);

  const items = entry.data?.data ?? (EMPTY_LIST as readonly JobSummary[]);

  return {
    data: entry.data,
    error: entry.error,
    isLoading: entry.data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    updatedAt: entry.updatedAt,
    refetch,
    items,
    meta: entry.data?.meta,
    pollingCount: poll ? items.filter((job) => isPollable(job)).length : 0,
  };
}

/**
 * The exact number of jobs matching a filter.
 *
 * Read from `meta.total`, which the API scopes to the filter and *not* to the
 * page — `?type=build&limit=1` returns one row and the true total. Counting
 * rows out of a page instead undercounts the moment the collection outgrows
 * that page, which is what the dashboard tiles used to do.
 *
 * Never polled: a count must not start a timer.
 */
export function useJobCount(
  filter: Omit<JobListQuery, "page" | "limit" | "sort">,
): number | undefined {
  return useJobs({ ...filter, limit: 1 }, { poll: false }).meta?.total;
}

/**
 * One job by id. Pass `null` to skip.
 *
 * The GET response is merged **over** anything remembered from the job's
 * trigger response, so the server stays authoritative for `status` and
 * `buildNumber` (which is what polling updates) while the per-type fields it
 * never returns are filled in from the POST.
 */
export function useJob(id: string | null): Async<JobView> {
  useEffect(() => {
    if (id === null) return;
    return jobDetailChannel.subscribe(id);
  }, [id]);

  const entry = useJobStore((state) =>
    id === null ? idleOf<JobView>() : (state.details[id] ?? idleOf<JobView>()),
  );
  const triggered = useJobStore((state) =>
    id === null ? undefined : state.triggered[id],
  );

  const refetch = useCallback(() => {
    if (id !== null) void jobDetailChannel.refetch(id);
  }, [id]);

  const data = entry.data ? { ...triggered, ...entry.data } : triggered;

  return {
    data,
    error: entry.error,
    isLoading: data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    updatedAt: entry.updatedAt,
    refetch,
  };
}
