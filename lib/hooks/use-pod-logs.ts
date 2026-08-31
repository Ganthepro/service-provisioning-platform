"use client";

import { useEffect, useRef, useState } from "react";
import { podsApi } from "@/lib/api/resources";
import type { Environment } from "@/lib/api/types";

export type LogConnectionState = "connecting" | "open" | "error" | "closed";

/**
 * The stream never ends on its own ("last 50 lines, then follows"), so the
 * buffer needs a cap or a long-open viewer grows memory unbounded. 1000
 * lines is generous for a debugging viewer — comfortably more scrollback
 * than an operator would actually read — while bounding memory to a few
 * hundred KB.
 */
const MAX_LINES = 1000;

/**
 * The published spec describes each SSE message as `{ log: string }` JSON —
 * curled against the live local backend, that's wrong: `event.data` is the
 * raw RFC3339-prefixed log text, ANSI color codes included, and one SSE
 * event routinely bundles several log lines (the server's multiple `data:`
 * fields, which `EventSource` joins with `\n` per the SSE spec) rather than
 * one line per event. See `docs/api-notes.md` §12 for the exact bytes.
 */
const ANSI_ESCAPE_PATTERN = /\x1b\[[0-9;]*m/g;

export interface PodLogTarget {
  namespace: Environment;
  podName: string;
  containerName: string;
}

export interface PodLogsResult {
  lines: string[];
  state: LogConnectionState;
  /** Manual close, independent of the effect's own cleanup. */
  disconnect: () => void;
}

/**
 * Owns exactly one `EventSource` for the lifetime of a non-null `target`.
 * Pass `null` when the log viewer isn't open — never construct this for
 * every row in a pod list, only for the one pod+container actually being
 * viewed.
 */
export function usePodLogs(target: PodLogTarget | null): PodLogsResult {
  // Destructured to primitives so the effect below depends on exactly the
  // fields that should reopen the stream — not on `target`'s identity, which
  // a caller may reallocate every render without the pod/container actually
  // changing.
  const namespace = target?.namespace;
  const podName = target?.podName;
  const containerName = target?.containerName;
  const targetKey =
    namespace && podName && containerName
      ? `${namespace}|${podName}|${containerName}`
      : null;

  const [lines, setLines] = useState<string[]>([]);
  const [state, setState] = useState<LogConnectionState>(
    targetKey ? "connecting" : "closed",
  );
  const [trackedKey, setTrackedKey] = useState(targetKey);
  const sourceRef = useRef<EventSource | null>(null);

  // Reset the buffer and connection state synchronously during render when
  // the target changes — the React-documented way to adjust state in
  // response to a changed prop, without an extra effect round-trip. This is
  // deliberately outside the effect below, so that effect's only setState
  // calls are the ones inside the EventSource's own callbacks, in response
  // to the external system telling us something changed.
  if (targetKey !== trackedKey) {
    setTrackedKey(targetKey);
    setLines([]);
    setState(targetKey ? "connecting" : "closed");
  }

  useEffect(() => {
    if (!namespace || !podName || !containerName) return;

    const url = podsApi.logsUrl(namespace, podName, containerName);
    const source = new EventSource(url);
    sourceRef.current = source;

    source.onopen = () => {
      // Every (re)connection — including the browser's own automatic retry
      // after a dropped stream — re-emits "last 50 lines, then follows".
      // Resetting the buffer here is the deliberate choice over
      // de-duplicating against what's already rendered: this is a debugging
      // aid, not an audit log, so a replayed 50-line window after a
      // reconnect is a minor, legible blip. De-duplication would need to
      // track a rolling window of recently-seen lines (lines aren't
      // otherwise unique — repeated log messages are common) purely to
      // avoid that blip, which isn't worth the complexity here.
      setLines([]);
      setState("open");
    };

    source.onmessage = (event) => {
      // `event.data` may bundle several log lines joined by `\n` (see the
      // module comment on `ANSI_ESCAPE_PATTERN`); the server pads a trailing
      // empty `data:` field onto every event, which becomes an empty string
      // here once split — drop it along with any other blank line.
      const newLines = (event.data as string)
        .split("\n")
        .filter((line) => line.length > 0)
        .map((line) => line.replace(ANSI_ESCAPE_PATTERN, ""));
      if (newLines.length === 0) return;

      setLines((prev) => {
        const combined = [...prev, ...newLines];
        return combined.length > MAX_LINES
          ? combined.slice(combined.length - MAX_LINES)
          : combined;
      });
    };

    source.onerror = () => {
      // `EventSource` retries a dropped connection on its own; CLOSED only
      // happens after a fatal close (e.g. the server ending the stream), so
      // that's the one case worth telling "reconnecting" apart from.
      setState(source.readyState === EventSource.CLOSED ? "closed" : "error");
    };

    return () => {
      source.close();
      sourceRef.current = null;
    };
  }, [namespace, podName, containerName]);

  const disconnect = () => {
    sourceRef.current?.close();
    sourceRef.current = null;
    setState("closed");
  };

  return { lines, state, disconnect };
}
