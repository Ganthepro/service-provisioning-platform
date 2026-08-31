import type { Environment, JobStatus, JobType } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { environmentColor } from "@/lib/design/environment";
import { jobTypeToken } from "@/lib/design/job-type";
import { podPhaseToken } from "@/lib/design/pod-status";
import { statusToken } from "@/lib/design/status";

/** Monospace tag identifying a job's type. */
export function JobTypeBadge({
  type,
  className,
}: {
  type: JobType;
  className?: string;
}) {
  const token = jobTypeToken(type);
  return (
    <span
      className={cn(
        "font-mono rounded-[var(--radius-chip)] px-[7px] py-[3px] text-[10.5px] font-semibold",
        className,
      )}
      style={{ color: token.color, background: token.background }}
    >
      {type}
    </span>
  );
}

/** Status pill with the pulsing dot the design uses for in-flight jobs. */
export function StatusBadge({
  status,
  className,
}: {
  status: JobStatus;
  className?: string;
}) {
  const token = statusToken(status);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[6px] rounded-[var(--radius-pill)] px-[9px] py-[3px] text-[11.5px] font-semibold",
        className,
      )}
      style={{ color: token.color, background: token.background }}
    >
      <span
        aria-hidden
        className={cn(
          "size-[6px] shrink-0 rounded-full",
          token.live && "animate-[var(--animate-pulse-soft)]",
        )}
        style={{ background: token.color }}
      />
      {status}
    </span>
  );
}

/** Pod phase pill — same shape as `StatusBadge`, but `phase` is free text. */
export function PodPhaseBadge({
  phase,
  className,
}: {
  phase: string;
  className?: string;
}) {
  const token = podPhaseToken(phase);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-[6px] rounded-[var(--radius-pill)] px-[9px] py-[3px] text-[11.5px] font-semibold",
        className,
      )}
      style={{ color: token.color, background: token.background }}
    >
      <span
        aria-hidden
        className={cn(
          "size-[6px] shrink-0 rounded-full",
          token.live && "animate-[var(--animate-pulse-soft)]",
        )}
        style={{ background: token.color }}
      />
      {phase}
    </span>
  );
}

/** Small square colour swatch marking a deploy target. */
export function EnvironmentDot({
  env,
  className,
}: {
  env: Environment | null | undefined;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn("size-[7px] shrink-0 rounded-[2px]", className)}
      style={{ background: environmentColor(env) }}
    />
  );
}

/** Neutral monospace chip, used for ids, template names and endpoints. */
export function Chip({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-mono text-ink-3 rounded-[var(--radius-chip-lg)] bg-white/6 px-[9px] py-1 text-xs",
        className,
      )}
    >
      {children}
    </span>
  );
}
