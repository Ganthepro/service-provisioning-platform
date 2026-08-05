"use client";

import { create } from "zustand";
import { usersApi } from "@/lib/api/resources";
import type { Paginated, User, UserListQuery } from "@/lib/api/types";
import { assertClientWrite, createChannel } from "./channel";
import { idleOf, type Entry } from "./entry";
import { parseQueryKey, queryKey } from "./keys";

export const userListKey = (query: UserListQuery) => queryKey(query);

interface UserState {
  lists: Record<string, Entry<Paginated<User>>>;
  setList: (key: string, patch: Partial<Entry<Paginated<User>>>) => void;
}

export const useUserStore = create<UserState>()((set) => ({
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

/** Users never poll — nothing about them changes without a mutation. */
export const userListChannel = createChannel<Paginated<User>>({
  fetch: (key, signal) =>
    usersApi.list(parseQueryKey<UserListQuery>(key), { signal }),
  read: (key) => useUserStore.getState().lists[key] ?? idleOf(),
  write: (key, patch) => useUserStore.getState().setList(key, patch),
});

export function invalidateUsers() {
  userListChannel.invalidate();
}
