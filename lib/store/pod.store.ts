"use client";

import { create } from "zustand";
import { podsApi } from "@/lib/api/resources";
import type { Environment, Pod } from "@/lib/api/types";
import { assertClientWrite, createChannel } from "./channel";
import { idleOf, type Entry } from "./entry";
import { parseQueryKey, queryKey } from "./keys";

interface PodQueryKey {
  namespace: Environment;
  serviceName: string;
}

export const podListKey = (query: PodQueryKey) => queryKey(query);

interface PodState {
  lists: Record<string, Entry<Pod[]>>;
  setList: (key: string, patch: Partial<Entry<Pod[]>>) => void;
}

export const usePodStore = create<PodState>()((set) => ({
  lists: {},
  setList: (key, patch) => {
    assertClientWrite();
    set((state) => ({
      lists: {
        ...state.lists,
        [key]: { ...(state.lists[key] ?? idleOf()), ...patch },
      },
    }));
  },
}));

/**
 * Safety cap on the page walk. `serviceName` is now an exact server-side
 * filter (see `docs/api-notes.md` §13), so this should almost always resolve
 * on page one — the walk stays only as a defensive fallback for a service
 * with more pods than one page holds (a large StatefulSet, a very
 * over-replicated Deployment). If a real service ever needs more than this,
 * the fix is a higher `limit`, not a bigger cap here.
 */
const MAX_PAGES = 10;
const PAGE_LIMIT = 100;

async function fetchPodsForService(
  key: string,
  signal: AbortSignal,
): Promise<Pod[]> {
  const { namespace, serviceName } = parseQueryKey<PodQueryKey>(key);
  const matched: Pod[] = [];
  let cursor: string | undefined;

  for (let page = 0; page < MAX_PAGES; page++) {
    const response = await podsApi.list(
      { namespace, serviceName, limit: PAGE_LIMIT, continue: cursor },
      { signal },
    );
    matched.push(...response.data);
    // `continue` absent means last page, regardless of `hasMore` — there is
    // nothing to hand back to the next iteration either way.
    if (!response.meta.hasMore || !response.meta.continue) break;
    cursor = response.meta.continue;
  }

  return matched;
}

/**
 * Pods have no terminal state the way jobs do (`isPollable`) — a `Running`
 * pod can crash-loop or get evicted at any moment, so there is nothing to
 * gate polling on. 15s is a deliberate middle ground: jobs are polled only
 * while a row is actively in flight (seconds to low minutes), whereas this
 * polls for as long as the Pods panel stays mounted — 5s for that usage
 * pattern would be needlessly chatty, while 15s still surfaces a restart or
 * a fresh rollout within one interaction. The channel's existing visibility
 * gating (`lib/store/channel.ts`) already pauses this when the tab is
 * hidden, same as every other polled resource.
 */
const POD_POLL_INTERVAL_MS = 15_000;

export const podListChannel = createChannel<Pod[]>({
  fetch: fetchPodsForService,
  read: (key) => usePodStore.getState().lists[key] ?? idleOf(),
  write: (key, patch) => usePodStore.getState().setList(key, patch),
  nextPollMs: () => POD_POLL_INTERVAL_MS,
});
