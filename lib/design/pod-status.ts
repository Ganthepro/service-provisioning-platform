/**
 * Pod phase presentation. `phase` is free text from Kubernetes (the API
 * doesn't declare a closed enum), so this maps the common values and falls
 * back neutrally for anything else rather than rendering blank.
 *
 * Unlike a job's `live` dot (reserved for a status actively in flight),
 * `Running` here is a steady, healthy state, not a pulsing one — a crash
 * loop or an eviction shows up as a different phase, not as "Running" with
 * a flag on it. `live` is reserved for `Pending`, the one phase that means
 * "still resolving right now".
 */
export interface PodPhaseToken {
  color: string;
  background: string;
  live: boolean;
}

const POD_PHASE_TOKENS: Record<string, PodPhaseToken> = {
  Running: {
    color: "var(--color-success)",
    background: "rgb(62 207 142 / 0.14)",
    live: false,
  },
  Pending: {
    color: "var(--color-pending)",
    background: "rgb(245 181 68 / 0.14)",
    live: true,
  },
  Succeeded: {
    color: "var(--color-ink-3)",
    background: "rgb(255 255 255 / 0.06)",
    live: false,
  },
  Failed: {
    color: "var(--color-danger)",
    background: "rgb(255 95 109 / 0.14)",
    live: false,
  },
  Unknown: {
    color: "var(--color-ink-4)",
    background: "rgb(255 255 255 / 0.05)",
    live: false,
  },
};

const FALLBACK_TOKEN: PodPhaseToken = {
  color: "var(--color-ink-4)",
  background: "rgb(255 255 255 / 0.05)",
  live: false,
};

export function podPhaseToken(phase: string): PodPhaseToken {
  return POD_PHASE_TOKENS[phase] ?? FALLBACK_TOKEN;
}
