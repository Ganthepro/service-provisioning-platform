import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "ghost"
  | "danger"
  | "danger-solid"
  | "link";

export type ButtonSize = "sm" | "md" | "lg";

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white border border-transparent hover:bg-accent-hover disabled:bg-accent/50",
  ghost:
    "bg-white/5 text-ink-1 border border-line-4 hover:bg-white/10 disabled:text-ink-6",
  danger:
    "bg-danger/10 text-danger-soft border border-danger/28 hover:bg-danger/20 disabled:text-danger-soft/50",
  "danger-solid":
    "bg-danger-solid text-white border border-transparent hover:bg-danger disabled:bg-danger-solid/50",
  link: "bg-transparent border-none text-accent-soft hover:text-accent-soft-hover p-0",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "rounded-[var(--radius-control)] px-3 py-[7px] text-[12.5px]",
  md: "rounded-[var(--radius-control)] px-[14px] py-[9px] text-[13px]",
  lg: "rounded-[var(--radius-field)] px-[18px] py-[11px] text-[13.5px]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Renders the inline spinner and blocks repeat submits. */
  loading?: boolean;
}

export function Button({
  variant = "ghost",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const isLink = variant === "link";
  return (
    <button
      type="button"
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center gap-[9px] font-semibold whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed",
        !isLink && SIZES[size],
        VARIANTS[variant],
        className,
      )}
      {...props}
    >
      {loading ? <Spinner /> : null}
      {children}
    </button>
  );
}

/** The design's inline submit spinner. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "animate-[var(--animate-spin-fast)] rounded-full border-2 border-white/35 border-t-white",
        "size-[13px] shrink-0",
        className,
      )}
    />
  );
}
