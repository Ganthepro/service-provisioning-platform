"use client";

import { create } from "zustand";
import { jobsApi } from "@/lib/api/resources";
import type {
  JobListQuery,
  JobSummary,
  JobView,
  Paginated,
  TriggeredJob,
} from "@/lib/api/types";
import { isPollable, POLL_INTERVAL_MS } from "@/lib/design/status";
import { assertClientWrite, createChannel } from "./channel";
import { idleOf, type Entry } from "./entry";
import { parseQueryKey, queryKey } from "./keys";

export const jobListKey = (query: JobListQuery) => queryKey(query);

interface JobState {
  lists: Record<string, Entry<Paginated<JobSummary>>>;
  details: Record<string, Entry<JobView>>;
  /**
   * The per-type fields (`service`, `triggeredBy`, `targetEnv`, `version`,
   * `branch`, `digest`, `template`) come back **only** on a trigger response —
   * no GET returns them. Keeping them here lets the detail screen show the
   * full record for a job the operator just triggered; without it those rows
   * are simply absent, since the UI never renders a field the response has no
   * place for. Owning the cache is what makes this expressible.
   */
  triggered: Record<string, TriggeredJob>;
  setList: (key: string, patch: Partial<Entry<Paginated<JobSummary>>>) => void;
  setDetail: (id: string, patch: Partial<Entry<JobView>>) => void;
  rememberTriggered: (job: TriggeredJob) => void;
}

export const useJobStore = create<JobState>()((set) => ({
  lists: {},
  details: {},
  triggered: {},
  setList: (key, patch) => {
    assertClientWrite();
    set((state) => ({
      lists: {
        ...state.lists,
        [key]: { ...(state.lists[key] ?? idleOf()), ...patch },
      },
    }));
  },
  setDetail: (id, patch) => {
    assertClientWrite();
    set((state) => ({
      details: {
        ...state.details,
        [id]: { ...(state.details[id] ?? idleOf()), ...patch },
      },
    }));
  },
  rememberTriggered: (job) => {
    assertClientWrite();
    set((state) => ({ triggered: { ...state.triggered, [job._id]: job } }));
  },
}));

export const jobListChannel = createChannel<Paginated<JobSummary>>({
  fetch: (key, signal) =>
    jobsApi.list(parseQueryKey<JobListQuery>(key), { signal }),
  read: (key) => useJobStore.getState().lists[key] ?? idleOf(),
  write: (key, patch) => useJobStore.getState().setList(key, patch),
  nextPollMs: (entry) => {
    const rows = entry.data?.data ?? [];
    // `isPollable`, not `isLiveStatus`: the API holds jobs stuck `running` for
    // days, and polling those would never stop and never observe anything.
    return rows.some((job) => isPollable(job)) ? POLL_INTERVAL_MS : null;
  },
});

/** Sidebar counts and lookups: same endpoint, but never polled. */
export const jobLookupChannel = createChannel<Paginated<JobSummary>>({
  fetch: (key, signal) =>
    jobsApi.list(parseQueryKey<JobListQuery>(key), { signal }),
  read: (key) => useJobStore.getState().lists[key] ?? idleOf(),
  write: (key, patch) => useJobStore.getState().setList(key, patch),
});

export const jobDetailChannel = createChannel<JobView>({
  fetch: (id, signal) => jobsApi.get(id, { signal }),
  read: (id) => useJobStore.getState().details[id] ?? idleOf(),
  write: (id, patch) => useJobStore.getState().setDetail(id, patch),
  nextPollMs: (entry) =>
    entry.data && isPollable(entry.data) ? POLL_INTERVAL_MS : null,
});

/** After a trigger: every mounted job list and count is stale. */
export function invalidateJobs() {
  jobListChannel.invalidate();
  jobLookupChannel.invalidate();
  jobDetailChannel.invalidate();
}
