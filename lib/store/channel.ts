import { isCanceled, type ApiError } from "@/lib/api/client";
import type { Entry } from "./entry";

/**
 * The fetch engine shared by every resource store.
 *
 * A "channel" owns one endpoint's worth of cache keys and handles the parts
 * that are identical across resources and easy to get subtly wrong:
 * reference-counted subscriptions, request de-duplication, abort on teardown,
 * and poll scheduling. What differs per resource — the poll predicate, the
 * invalidation fan-out — is supplied by the caller.
 *
 * Everything in here is bookkeeping, deliberately kept **outside** zustand
 * state: putting a refcount in the store would notify every subscriber and
 * re-render the whole list each time a component mounted.
 */

/**
 * Long enough to absorb StrictMode's dev double-mount and rapid pagination,
 * short enough that a genuinely abandoned request dies promptly.
 */
const TEARDOWN_GRACE_MS = 250;

interface KeyRecord {
  refs: number;
  controller: AbortController | undefined;
  inflight: Promise<void> | undefined;
  pollTimer: ReturnType<typeof setTimeout> | undefined;
  teardownTimer: ReturnType<typeof setTimeout> | undefined;
}

export interface ChannelOptions<T> {
  /**
   * The key **is** the canonical serialisation of the request, so the fetcher
   * can recover the query from it. That is what lets a hook depend on a single
   * string and keeps `exhaustive-deps` honest without a disable comment.
   */
  fetch: (key: string, signal: AbortSignal) => Promise<T>;
  read: (key: string) => Entry<T>;
  write: (key: string, patch: Partial<Entry<T>>) => void;
  /** ms until the next poll, or null to stop. Omit to never poll. */
  nextPollMs?: (entry: Entry<T>) => number | null;
}

/** `T` is not referenced: a channel's surface is the same whatever it fetches. */
export interface Channel {
  /** Mount a key; returns the unsubscribe. Fetches on the 0→1 transition. */
  subscribe(key: string): () => void;
  refetch(key: string): Promise<void>;
  /** Refetch every key that still has a live subscriber. */
  invalidate(match?: (key: string) => boolean): void;
  activeKeys(): string[];
}

export function createChannel<T>(options: ChannelOptions<T>): Channel {
  const records = new Map<string, KeyRecord>();

  function recordFor(key: string): KeyRecord {
    let record = records.get(key);
    if (!record) {
      record = {
        refs: 0,
        controller: undefined,
        inflight: undefined,
        pollTimer: undefined,
        teardownTimer: undefined,
      };
      records.set(key, record);
    }
    return record;
  }

  function run(key: string): Promise<void> {
    const record = recordFor(key);
    // De-dupe: a poll tick racing a manual refetch joins the same request.
    if (record.inflight) return record.inflight;

    const hasData = options.read(key).data !== undefined;
    options.write(key, {
      status: hasData ? "refreshing" : "loading",
      error: undefined,
    });

    const controller = new AbortController();
    record.controller = controller;

    const promise = options
      .fetch(key, controller.signal)
      .then((data) => {
        options.write(key, {
          data,
          status: "success",
          error: undefined,
          updatedAt: Date.now(),
        });
      })
      .catch((error: unknown) => {
        // An abort is not a failure; painting an error state for a superseded
        // request is the classic bug this guard exists to prevent.
        if (isCanceled(error)) return;
        options.write(key, { status: "error", error: error as ApiError });
      })
      .finally(() => {
        record.inflight = undefined;
        record.controller = undefined;
        schedulePoll(key);
      });

    record.inflight = promise;
    return promise;
  }

  function schedulePoll(key: string) {
    const record = recordFor(key);
    if (record.pollTimer) {
      clearTimeout(record.pollTimer);
      record.pollTimer = undefined;
    }
    if (record.refs === 0 || !options.nextPollMs) return;
    // A hidden tab should not keep hitting the API.
    if (typeof document !== "undefined" && document.visibilityState === "hidden")
      return;

    const entry = options.read(key);
    // Never retry-loop against a broken API.
    if (entry.status === "error") return;

    const delay = options.nextPollMs(entry);
    if (delay === null) return;

    // Chained setTimeout, never setInterval: a response slower than the
    // interval can then never stack a second request on top of itself.
    record.pollTimer = setTimeout(() => void run(key), delay);
  }

  function teardown(key: string) {
    const record = records.get(key);
    if (!record || record.refs > 0) return;
    if (record.pollTimer) clearTimeout(record.pollTimer);
    record.controller?.abort();
    records.delete(key);
    // The entry itself stays in the store on purpose: navigating back is then
    // instant and stale-while-revalidate rather than another skeleton.
  }

  return {
    subscribe(key) {
      const record = recordFor(key);
      if (record.teardownTimer) {
        clearTimeout(record.teardownTimer);
        record.teardownTimer = undefined;
      }
      record.refs += 1;

      if (record.refs === 1) {
        // A second mounter never reaches run(); it joins the existing request.
        if (!record.inflight) void run(key);
        else schedulePoll(key);
      }

      return () => {
        const current = records.get(key);
        if (!current) return;
        current.refs -= 1;
        if (current.refs > 0) return;
        if (current.pollTimer) {
          clearTimeout(current.pollTimer);
          current.pollTimer = undefined;
        }
        current.teardownTimer = setTimeout(
          () => teardown(key),
          TEARDOWN_GRACE_MS,
        );
      };
    },

    refetch: run,

    invalidate(match) {
      for (const [key, record] of records) {
        if (record.refs > 0 && (!match || match(key))) void run(key);
      }
    },

    activeKeys: () =>
      [...records].filter(([, r]) => r.refs > 0).map(([key]) => key),
  };
}

/**
 * Resume polling when the tab comes back into view. Mounted once by the
 * console shell; every channel that polls should be listed.
 */
export function wakeChannels(channels: readonly Channel[]) {
  if (typeof document === "undefined") return () => {};
  const onVisibilityChange = () => {
    if (document.visibilityState !== "visible") return;
    for (const channel of channels) {
      for (const key of channel.activeKeys()) void channel.refetch(key);
    }
  };
  document.addEventListener("visibilitychange", onVisibilityChange);
  return () =>
    document.removeEventListener("visibilitychange", onVisibilityChange);
}

/**
 * Guards the invariant that makes module-level stores safe in the App Router:
 * nothing may write during SSR, or one request's data leaks into another's
 * HTML. Every write goes through an effect or an event handler, so this should
 * never fire — it exists to catch the day someone changes that.
 */
export function assertClientWrite() {
  if (process.env.NODE_ENV !== "production" && typeof window === "undefined") {
    throw new Error(
      "Store written on the server — module state leaks across requests.",
    );
  }
}
