import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The surface every panel in the console sits on. */
export function Card({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-surface border-line-2 rounded-[var(--radius-card-lg)] border",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-5 pt-4 pb-[13px]",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="font-display m-0 text-[17px] font-semibold">{title}</h2>
        {subtitle ? (
          <div className="text-ink-5 mt-[3px] text-xs">{subtitle}</div>
        ) : null}
      </div>
      {action ? <div className="flex-none">{action}</div> : null}
    </div>
  );
}
