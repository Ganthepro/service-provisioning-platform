"use client";

import { create } from "zustand";
import { ghcrApi, type ImageVersion } from "@/lib/api/ghcr";
import { assertClientWrite, createChannel } from "./channel";
import { idleOf, type Entry } from "./entry";

/**
 * GHCR image tags, keyed by package name.
 *
 * The key is the microservice's `name` verbatim — no `queryKey()` serialisation,
 * because the request has exactly one parameter and the name round-trips as
 * itself.
 *
 * Never polled: a tag list changes when a build finishes, and the deploy dialog
 * is open for seconds. Reopening it refetches on the `refs 0→1` transition, so
 * a build that lands in between is picked up without an invalidation hook.
 */
interface ImageState {
  versions: Record<string, Entry<readonly ImageVersion[]>>;
  setVersions: (
    packageName: string,
    patch: Partial<Entry<readonly ImageVersion[]>>,
  ) => void;
}

export const useImageStore = create<ImageState>()((set) => ({
  versions: {},
  setVersions: (packageName, patch) => {
    assertClientWrite();
    set((state) => ({
      versions: {
        ...state.versions,
        [packageName]: { ...(state.versions[packageName] ?? idleOf()), ...patch },
      },
    }));
  },
}));

export const imageVersionChannel = createChannel<readonly ImageVersion[]>({
  fetch: (packageName, signal) => ghcrApi.listVersions(packageName, { signal }),
  read: (packageName) => useImageStore.getState().versions[packageName] ?? idleOf(),
  write: (packageName, patch) =>
    useImageStore.getState().setVersions(packageName, patch),
});
