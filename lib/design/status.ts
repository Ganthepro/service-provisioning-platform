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
