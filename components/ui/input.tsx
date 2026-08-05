import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TextInputProps
  extends InputHTMLAttributes<HTMLInputElement> {
  /** Render the value in IBM Plex Mono — ids, versions, URLs, branches. */
  mono?: boolean;
  invalid?: boolean;
}

export function TextInput({
  mono = false,
  invalid = false,
  className,
  ...props
}: TextInputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        "bg-canvas text-ink border-line-4 w-full rounded-[var(--radius-control)] border px-3 py-[10px] text-[13.5px]",
        "placeholder:text-ink-6 focus:border-accent transition-colors",
        invalid && "border-danger/60 focus:border-danger",
        mono && "font-mono",
        className,
      )}
      {...props}
    />
  );
}

/** The rounded search field that heads every list screen. */
export function SearchInput({
  className,
  containerClassName,
  ...props
}: TextInputProps & { containerClassName?: string }) {
  return (
    <div
      className={cn(
        "bg-surface border-line-3 flex items-center gap-2 rounded-[var(--radius-field)] border px-3",
        containerClassName,
      )}
    >
      <span aria-hidden className="text-ink-6 text-[13px]">
        ⌕
      </span>
      <input
        type="search"
        className={cn(
          "text-ink placeholder:text-ink-6 min-w-0 flex-1 border-none bg-transparent py-[10px] text-[13.5px]",
          "[&::-webkit-search-cancel-button]:appearance-none",
          className,
        )}
        {...props}
      />
    </div>
  );
}

export function Label({
  children,
  htmlFor,
  className,
}: {
  children: ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "text-ink-2 mb-2 block text-[12.5px] font-semibold",
        className,
      )}
    >
      {children}
    </label>
  );
}

/** Label + control + optional hint, wired up for screen readers. */
export function Field({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? (
        <p className="text-ink-5 mt-[7px] mb-0 text-[11.5px] leading-[1.5]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
