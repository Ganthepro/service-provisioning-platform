import { cn } from "@/lib/cn";

/**
 * Shown while a view is refetching jobs that Jenkins has not settled yet.
 * The API exposes no push channel, so polling is the only way a status change
 * reaches the screen.
 */
export function PollIndicator({
  liveCount,
  intervalMs,
  noun = "row",
  className,
}: {
  liveCount: number;
  intervalMs?: number;
  noun?: string;
  className?: string;
}) {
  if (liveCount === 0) return null;

  const plural = liveCount === 1 ? "" : "s";
  const label = intervalMs
    ? `polling ${liveCount} live ${noun}${plural} every ${Math.round(intervalMs / 1000)}s`
    : `refetching ${liveCount} live ${noun}${plural}`;

  return (
    <div
      aria-live="polite"
      className={cn(
        "text-accent-soft flex flex-none items-center gap-[7px] text-[11.5px]",
        className,
      )}
    >
      <span
        aria-hidden
        className="border-accent-soft/30 border-t-accent-soft size-[11px] animate-[var(--animate-spin-fast)] rounded-full border-2"
      />
      {label}
    </div>
  );
}
