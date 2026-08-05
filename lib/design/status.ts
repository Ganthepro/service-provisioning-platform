import type { JobStatus } from "@/lib/api/types";

/**
 * Job status presentation, transcribed from the design's `sm()` helper.
 * `running` is the only status that animates.
 */
export interface StatusToken {
  /** Foreground colour, also used for the leading dot. */
  color: string;
  /** Pill background. */
  background: string;
  /** True when the dot should pulse. */
  live: boolean;
}

export const STATUS_TOKENS: Record<JobStatus, StatusToken> = {
  pending: {
    color: "var(--color-pending)",
    background: "rgb(245 181 68 / 0.14)",
    live: false,
  },
  running: {
    color: "var(--color-accent)",
    background: "rgb(139 92 246 / 0.16)",
    live: true,
  },
  success: {
    color: "var(--color-success)",
    background: "rgb(62 207 142 / 0.14)",
    live: false,
  },
  failure: {
    color: "var(--color-danger)",
    background: "rgb(255 95 109 / 0.14)",
    live: false,
  },
};

export const JOB_STATUSES: JobStatus[] = [
  "pending",
  "running",
  "success",
  "failure",
];

export function statusToken(status: JobStatus): StatusToken {
  return STATUS_TOKENS[status] ?? STATUS_TOKENS.pending;
}

/** A job is "live" while Jenkins has not reported a terminal status. */
export function isLiveStatus(status: JobStatus): boolean {
  return status === "pending" || status === "running";
}

/** How often live jobs are refetched. */
export const POLL_INTERVAL_MS = 5_000;

/**
 * A pipeline that has not reported back in this long is never going to.
 *
 * Without this cutoff the console polls forever: the dev API currently holds
 * seven jobs stuck in `pending`/`running` between 24 and 113 hours old, so
 * "poll while any job is live" would mean 720 requests an hour, indefinitely,
 * that can never observe a change.
 */
export const ASSUME_ABANDONED_MS = 30 * 60_000;

/**
 * Whether a job is worth polling — live *and* recent enough that Jenkins might
 * still report on it. Distinct from `isLiveStatus`, which still drives the
 * badge colour: an abandoned job should keep rendering as `running`.
 */
export function isPollable(
  job: { status: JobStatus; createdAt: string },
  now: number = Date.now(),
): boolean {
  if (!isLiveStatus(job.status)) return false;
  const started = Date.parse(job.createdAt);
  if (Number.isNaN(started)) return false;
  return now - started < ASSUME_ABANDONED_MS;
}
