import type { JobType } from "@/lib/api/types";

/** Job type presentation, transcribed from the design's `tm()` helper. */
export interface JobTypeToken {
  color: string;
  background: string;
}

export const JOB_TYPE_TOKENS: Record<JobType, JobTypeToken> = {
  initialize: {
    color: "var(--color-accent-soft)",
    background: "rgb(139 92 246 / 0.16)",
  },
  build: {
    color: "var(--color-info-soft)",
    background: "rgb(86 182 242 / 0.14)",
  },
  deploy: {
    color: "var(--color-success-soft)",
    background: "rgb(62 207 142 / 0.13)",
  },
  destroy: {
    color: "var(--color-danger-soft)",
    background: "rgb(255 95 109 / 0.13)",
  },
};

const FALLBACK: JobTypeToken = {
  color: "var(--color-ink-3)",
  background: "rgb(255 255 255 / 0.07)",
};

/** Declaration order matches the pipeline lifecycle, not the API enum. */
export const JOB_TYPES: JobType[] = [
  "initialize",
  "build",
  "deploy",
  "destroy",
];

export function jobTypeToken(type: JobType): JobTypeToken {
  return JOB_TYPE_TOKENS[type] ?? FALLBACK;
}

/** DTO name shown on the job detail page, per type. */
export const JOB_TYPE_DTO: Record<JobType, string> = {
  initialize: "InitializeJobDto",
  build: "BuildJobDto",
  deploy: "DeployJobDto",
  destroy: "DestroyJobDto",
};
