"use client";

import { create } from "zustand";
import { microservicesApi } from "@/lib/api/resources";
import type {
  Microservice,
  MicroserviceListQuery,
  Paginated,
} from "@/lib/api/types";
import { assertClientWrite, createChannel } from "./channel";
import { idleOf, type Entry } from "./entry";
import { parseQueryKey, queryKey } from "./keys";

export const microserviceListKey = (query: MicroserviceListQuery) =>
  queryKey(query);

interface MicroserviceState {
  lists: Record<string, Entry<Paginated<Microservice>>>;
  details: Record<string, Entry<Microservice>>;
  setList: (key: string, patch: Partial<Entry<Paginated<Microservice>>>) => void;
  setDetail: (id: string, patch: Partial<Entry<Microservice>>) => void;
}

/**
 * Lists and details live in separate maps rather than one namespaced map, so
 * `Entry<Paginated<Microservice>>` and `Entry<Microservice>` stay distinct at
 * the type level and a service id can never collide with a filter hash.
 */
export const useMicroserviceStore = create<MicroserviceState>()((set) => ({
  lists: {},
  details: {},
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
}));

export const microserviceListChannel = createChannel<Paginated<Microservice>>({
  fetch: (key, signal) =>
    microservicesApi.list(parseQueryKey<MicroserviceListQuery>(key), { signal }),
  read: (key) => useMicroserviceStore.getState().lists[key] ?? idleOf(),
  write: (key, patch) => useMicroserviceStore.getState().setList(key, patch),
});

/**
 * A list refresh deliberately does not write `details`: cross-populating means
 * two writers racing on one entry, and the detail channel's poll predicate
 * firing on data it did not fetch.
 */
export const microserviceDetailChannel = createChannel<Microservice>({
  fetch: (id, signal) => microservicesApi.get(id, { signal }),
  read: (id) => useMicroserviceStore.getState().details[id] ?? idleOf(),
  write: (id, patch) => useMicroserviceStore.getState().setDetail(id, patch),
});

export function invalidateMicroservices() {
  microserviceListChannel.invalidate();
  microserviceDetailChannel.invalidate();
}
