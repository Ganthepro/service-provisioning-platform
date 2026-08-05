"use client";

import { create } from "zustand";
import { templatesApi } from "@/lib/api/resources";
import type { Paginated, Template, TemplateListQuery } from "@/lib/api/types";
import { assertClientWrite, createChannel } from "./channel";
import { idleOf, type Entry } from "./entry";
import { parseQueryKey, queryKey } from "./keys";

export const templateListKey = (query: TemplateListQuery) => queryKey(query);

interface TemplateState {
  lists: Record<string, Entry<Paginated<Template>>>;
  setList: (key: string, patch: Partial<Entry<Paginated<Template>>>) => void;
}

export const useTemplateStore = create<TemplateState>()((set) => ({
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

export const templateListChannel = createChannel<Paginated<Template>>({
  fetch: (key, signal) =>
    templatesApi.list(parseQueryKey<TemplateListQuery>(key), { signal }),
  read: (key) => useTemplateStore.getState().lists[key] ?? idleOf(),
  write: (key, patch) => useTemplateStore.getState().setList(key, patch),
});

export function invalidateTemplates() {
  templateListChannel.invalidate();
}
