import type { Environment } from "@/lib/api/types";

/** Environment accent colours, transcribed from the design's `em()` helper. */
export const ENVIRONMENT_COLORS: Record<Environment, string> = {
  dev: "var(--color-env-dev)",
  staging: "var(--color-env-staging)",
  prod: "var(--color-env-prod)",
};

/** Promotion order, which is how the deploy modal lists them. */
export const ENVIRONMENTS: Environment[] = ["dev", "staging", "prod"];

export function environmentColor(env: Environment | null | undefined): string {
  if (!env) return "var(--color-ink-4)";
  return ENVIRONMENT_COLORS[env] ?? "var(--color-ink-4)";
}
