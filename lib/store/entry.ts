import type { ApiError } from "@/lib/api/client";

/**
 * One cache entry: the data, plus everything a view needs to decide what to
 * paint. `refreshing` is distinct from `loading` so a background refetch keeps
 * the previous page on screen instead of flashing a skeleton.
 */
export type EntryStatus =
  | "idle"
  | "loading"
  | "refreshing"
  | "success"
  | "error";

export interface Entry<T> {
  data: T | undefined;
  status: EntryStatus;
  error: ApiError | undefined;
  /** ms epoch of the last successful load; 0 = never. */
  updatedAt: number;
}

/**
 * A single frozen instance, returned by selectors for a key that has no entry
 * yet.
 *
 * This matters more than it looks: zustand reads through
 * `useSyncExternalStore`, which compares snapshots by reference. A selector
 * that built a fresh `{ status: "idle", … }` object each call would look
 * changed on every check and spin React forever. The rule for this codebase is
 * that a selector returns either a value already in the store, or a frozen
 * module constant — never a new literal.
 */
const IDLE: Entry<never> = Object.freeze({
  data: undefined,
  status: "idle",
  error: undefined,
  updatedAt: 0,
});

export function idleOf<T>(): Entry<T> {
  return IDLE as unknown as Entry<T>;
}
