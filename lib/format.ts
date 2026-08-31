import type { JobSummary, User } from "@/lib/api/types";

/**
 * Relative time, matching the design's `rel()` helper exactly:
 * "just now" / "12m ago" / "5h ago" / "yesterday" / "3d ago".
 *
 * Depends on the current clock, so only call this on the client — see
 * `components/ui/relative-time.tsx`.
 */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const minutes = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "yesterday" : `${days}d ago`;
}

/**
 * Stable absolute timestamp, matching the design's `abs()` helper.
 * Rendered with an explicit UTC time zone so the server and the client agree
 * during hydration; `RelativeTime` swaps in the local-time version on mount.
 */
export function absoluteTime(iso: string, timeZone?: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timeZone ?? "UTC",
  });
}

/** Full name, or a truncated id when the user cannot be resolved. */
export function userLabel(
  id: string | null | undefined,
  users: readonly User[],
): string {
  if (!id) return ABSENT;
  const user = users.find((u) => u._id === id);
  if (user) return `${user.firstname} ${user.lastname}`;
  return `${id.slice(0, 8)}…`;
}

export function initials(user: {
  firstname: string;
  lastname: string;
}): string {
  return `${user.firstname[0] ?? ""}${user.lastname[0] ?? ""}`.toUpperCase();
}

/**
 * Rendered for a field the DTO *declares* but this record leaves empty — an
 * unresolvable `createdBy`, a `buildNumber` Jenkins has not assigned yet.
 *
 * Never used to stand in for a field the response has no place for: those get
 * no row and no column at all. See `docs/api-notes.md`.
 */
export const ABSENT = "—";

/** Jenkins links are only meaningful once a build number has been assigned. */
export function hasBuildNumber(job: Pick<JobSummary, "buildNumber">): boolean {
  return job.buildNumber !== undefined && job.buildNumber !== null;
}

export function buildLabel(job: Pick<JobSummary, "buildNumber">): string {
  return hasBuildNumber(job) ? `#${job.buildNumber}` : ABSENT;
}

/**
 * Best-guess service name from a pod name, using the deploy convention
 * observed against the live API: `${serviceName}-primary-<replicaset-hash>-<pod-suffix>`.
 * `Pod` carries no service field (see `docs/api-notes.md`), so this is a
 * heuristic default for the log dialog's free-text container field, not a
 * guarantee — the field lets an operator override it if the guess is wrong.
 *
 *   service-provisioning-platform-api-primary-5b674665f4-t6h9s
 *     -> service-provisioning-platform-api
 *   service-provisioning-platform-primary-6b7585db89-w69r4
 *     -> service-provisioning-platform
 *   some-unrelated-pod-name (no match) -> unchanged
 */
const POD_NAME_SUFFIX_PATTERN = /-primary-[0-9a-z]+-[0-9a-z]+$/;

export function guessServiceName(podName: string): string {
  return podName.replace(POD_NAME_SUFFIX_PATTERN, "") || podName;
}
