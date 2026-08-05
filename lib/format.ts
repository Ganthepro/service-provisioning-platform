import type { JobResponseDto, UserResponseDto } from "@/lib/api/types";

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
  users: readonly UserResponseDto[],
): string {
  if (!id) return "—";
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

/** The one-line summary shown in a job row's "Detail" column. */
export function jobDetail(
  job: JobResponseDto,
  templateName?: string | null,
): string {
  switch (job.type) {
    case "deploy":
      return `${job.targetEnv} · ${job.version}`;
    case "build":
      return `${job.version} · ${job.branch}`;
    case "initialize":
      return templateName ?? "from template";
    case "destroy":
      return "teardown";
  }
}

/** Jenkins links are only meaningful once a build number has been assigned. */
export function hasBuildNumber(
  job: Pick<JobResponseDto, "buildNumber">,
): boolean {
  return job.buildNumber !== undefined && job.buildNumber !== null;
}

export function buildLabel(job: Pick<JobResponseDto, "buildNumber">): string {
  return hasBuildNumber(job) ? `#${job.buildNumber}` : "—";
}
