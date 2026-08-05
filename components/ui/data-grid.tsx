import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * CSS-grid table shell. The design lays every table out with an explicit
 * `grid-template-columns` string shared by the header and its rows, and gives
 * wide tables a `min-width` so they scroll horizontally rather than squashing.
 */

export function DataGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "bg-surface border-line-2 overflow-x-auto rounded-[var(--radius-card-lg)] border",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface RowLayout {
  columns: string;
  minWidth?: number;
}

export function DataGridHeader({
  columns,
  minWidth,
  labels,
  className,
}: RowLayout & { labels: ReactNode[]; className?: string }) {
  return (
    <div
      role="row"
      className={cn(
        "border-line text-ink-6 grid gap-3 border-b px-5 py-[11px] text-[10.5px] font-bold tracking-[.07em] uppercase",
        className,
      )}
      style={gridStyle(columns, minWidth)}
    >
      {labels.map((label, i) => (
        <div role="columnheader" key={i}>
          {label}
        </div>
      ))}
    </div>
  );
}

export function DataGridRow({
  columns,
  minWidth,
  children,
  onClick,
  href,
  containsControls = false,
  className,
  style,
}: RowLayout & {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  /**
   * Set when a cell holds its own checkbox, link or button. A clickable row is
   * normally a `<button>`, and nesting an interactive element inside one is
   * invalid HTML — so such a row stays a `<div>`, and the controls inside it
   * are what keyboard users reach.
   */
  containsControls?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const shared = cn(
    "grid items-center gap-3 border-b border-b-white/5 px-5 py-[13px] text-left text-[13px]",
    (onClick || href) && "cursor-pointer transition-colors hover:bg-white/3",
    className,
  );
  const layout = { ...gridStyle(columns, minWidth), ...style };

  if (onClick && !containsControls) {
    return (
      <button type="button" onClick={onClick} className={cn(shared, "w-full")} style={layout}>
        {children}
      </button>
    );
  }

  if (onClick) {
    return (
      <div role="row" onClick={onClick} className={shared} style={layout}>
        {children}
      </div>
    );
  }

  return (
    <div role="row" className={shared} style={layout}>
      {children}
    </div>
  );
}

function gridStyle(columns: string, minWidth?: number): CSSProperties {
  return {
    gridTemplateColumns: columns,
    minWidth: minWidth ? `${minWidth}px` : undefined,
  };
}

/** Single-line cell that ellipsises rather than wrapping. */
export function Truncate({
  children,
  className,
  title,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <div
      title={title}
      className={cn("min-w-0 overflow-hidden text-ellipsis whitespace-nowrap", className)}
    >
      {children}
    </div>
  );
}
