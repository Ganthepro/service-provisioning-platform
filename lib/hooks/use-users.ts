"use client";

import { useCallback, useEffect } from "react";
import type { Paginated, User, UserListQuery } from "@/lib/api/types";
import { idleOf } from "@/lib/store/entry";
import {
  userListChannel,
  userListKey,
  useUserStore,
} from "@/lib/store/user.store";
import { EMPTY_LIST, type AsyncList } from "./types";

/** Big enough to hold the whole collection, so lookups need no pagination. */
export const USER_LOOKUP_QUERY: UserListQuery = {
  limit: 200,
  sort: "firstname",
};

/**
 * A page of users.
 *
 * Pass `null` to skip — for a fetch that depends on another one having
 * resolved first.
 *
 * There is deliberately no `useState` here: the hook subscribes in an effect
 * and reads through zustand's `useSyncExternalStore`, which is what keeps it
 * clear of this repo's `react-hooks/set-state-in-effect` error rule. Mirroring
 * store data into local state would trip it immediately.
 */
export function useUsers(query: UserListQuery | null): AsyncList<User> {
  // The key *is* the query — the channel's fetcher parses it back — so it is
  // the only dependency the effect needs.
  const key = query === null ? null : userListKey(query);

  useEffect(() => {
    if (key === null) return;
    return userListChannel.subscribe(key);
  }, [key]);

  const entry = useUserStore((state) =>
    key === null
      ? idleOf<Paginated<User>>()
      : (state.lists[key] ?? idleOf<Paginated<User>>()),
  );

  const refetch = useCallback(() => {
    if (key !== null) void userListChannel.refetch(key);
  }, [key]);

  return {
    data: entry.data,
    error: entry.error,
    isLoading: entry.data === undefined && entry.status !== "error",
    isRefreshing: entry.status === "refreshing",
    isError: entry.status === "error",
    updatedAt: entry.updatedAt,
    refetch,
    items: entry.data?.data ?? (EMPTY_LIST as readonly User[]),
    meta: entry.data?.meta,
  };
}
