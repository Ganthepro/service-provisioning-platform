"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { absoluteTime, relativeTime } from "@/lib/format";

/** Never fires; the snapshot pair alone distinguishes server from client. */
const noopSubscribe = () => () => {};

/**
 * True only after hydration. `useSyncExternalStore` is the supported way to
 * branch on "am I in the browser" without a setState-in-effect.
 */
function useIsClient() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * Renders a timestamp as relative time ("12m ago"), which the design uses
 * everywhere.
 *
 * `Date.now()` and the viewer's time zone differ between the server render and
 * the browser, so the first paint is the stable UTC absolute string and the
 * relative form is swapped in after hydration. That keeps hydration clean while
 * still ending up at the intended UI.
 */
export function RelativeTime({
  iso,
  className,
  /** Also show the absolute timestamp, as the job detail header does. */
  withAbsolute = false,
}: {
  iso: string;
  className?: string;
  withAbsolute?: boolean;
}) {
  const isClient = useIsClient();

  // Re-render on roughly the polling cadence so "just now" becomes "1m ago"
  // without needing a navigation. Setting state from the interval callback is
  // fine; only synchronous setState in an effect body is not.
  const [, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(timer);
  }, []);

  if (!isClient) {
    return (
      <time dateTime={iso} className={className} suppressHydrationWarning>
        {absoluteTime(iso)}
      </time>
    );
  }

  const relative = relativeTime(iso);
  const absolute = absoluteTime(iso, undefined);

  return (
    <time dateTime={iso} title={absolute} className={className}>
      {withAbsolute ? `${absolute} · ${relative}` : relative}
    </time>
  );
}

/** Absolute-only timestamp, for record field lists. */
export function AbsoluteTime({
  iso,
  className,
}: {
  iso: string;
  className?: string;
}) {
  const isClient = useIsClient();

  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {isClient ? absoluteTime(iso, undefined) : absoluteTime(iso)}
    </time>
  );
}
