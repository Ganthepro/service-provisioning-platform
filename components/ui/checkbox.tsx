"use client";

import { cn } from "@/lib/cn";

/**
 * The native control, themed with `accent-color`.
 *
 * A Radix checkbox would render a `button`, which cannot live inside a
 * clickable table row — and the one thing this needs beyond a plain input,
 * `indeterminate`, is a DOM property Radix does not model either.
 */
export function Checkbox({
  checked,
  indeterminate = false,
  onCheckedChange,
  label,
  className,
}: {
  checked: boolean;
  /** The "some but not all" header state. */
  indeterminate?: boolean;
  onCheckedChange: (next: boolean) => void;
  /** Visually hidden, but the only thing a screen reader has to go on. */
  label: string;
  className?: string;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      // `indeterminate` has no HTML attribute — it can only be set on the
      // element. A ref callback is how you reach it without touching a ref
      // object during render, which `react-hooks/refs` forbids.
      ref={(element) => {
        if (element) element.indeterminate = indeterminate;
      }}
      onChange={(event) => onCheckedChange(event.target.checked)}
      // The row underneath navigates on click; toggling must not also.
      onClick={(event) => event.stopPropagation()}
      className={cn(
        "size-[15px] flex-none cursor-pointer accent-[var(--color-accent)]",
        className,
      )}
    />
  );
}
