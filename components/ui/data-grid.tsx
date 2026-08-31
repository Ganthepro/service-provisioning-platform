import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * CSS-grid table shell. The design lays every table out with an explicit
 * `grid-template-columns` string shared by the header and its rows, and gives
 * wide tables a `min-width` so they scroll horizontally rather than squashing.
 *
 * Below the `sm` breakpoint, `DataGridHeader` disappears and each
 * `DataGridRow` renders its `cells` as a labelled stack instead of a grid row
 * — see `DataGridCell` for how a cell controls its mobile presentation.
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
        "border-line text-ink-6 hidden gap-3 border-b px-5 py-[11px] text-[10.5px] font-bold tracking-[.07em] uppercase sm:grid",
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

export interface DataGridCell {
  /**
   * Header text (desktop) *and* the label shown next to the value in the
   * mobile stacked card — single source of truth so the two can never drift.
   * Pass "" for columns with no meaningful header text (actions, chevrons).
   */
  label: string;
  content: ReactNode;
  /** Exactly one cell per row: becomes the mobile card's unlabelled heading. */
  primary?: boolean;
  /**
   * Renders compactly, unlabelled, in the leading row beside `primary` (e.g.
   * a selection checkbox or a small type badge).
   */
  leading?: boolean;
  /**
   * Dropped from the mobile card entirely (desktop unaffected) — for purely
   * decorative cells such as a "›" affordance that's redundant once the
   * whole card is tappable.
   */
  hideOnMobile?: boolean;
  className?: string;
}

export function DataGridRow({
  columns,
  minWidth,
  cells,
  onClick,
  href,
  containsControls = false,
  className,
  style,
}: RowLayout & {
  cells: DataGridCell[];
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
    "border-b border-b-white/5 px-5 py-[13px] text-left text-[13px]",
    (onClick || href) && "cursor-pointer transition-colors hover:bg-white/3",
    className,
  );

  const leading = cells.filter((cell) => cell.leading);
  const primary = cells.find((cell) => cell.primary);
  const rest = cells.filter(
    (cell) => !cell.primary && !cell.leading && !cell.hideOnMobile,
  );

  const body = (
    <>
      {/* sm and up: the CSS-grid table row, unchanged from before. */}
      <div
        className="hidden items-center gap-3 sm:grid"
        style={{ ...gridStyle(columns, minWidth), ...style }}
      >
        {cells.map((cell, i) => (
          <div key={i} className={cell.className}>
            {cell.content}
          </div>
        ))}
      </div>

      {/* Below sm: a labelled stack instead of a grid row. */}
      <div className="flex flex-col gap-[9px] sm:hidden">
        {leading.length > 0 || primary ? (
          <div className="flex items-center gap-3">
            {leading.map((cell, i) => (
              <div key={i} className="flex-none">
                {cell.content}
              </div>
            ))}
            {primary ? (
              <div className="min-w-0 flex-1">{primary.content}</div>
            ) : null}
          </div>
        ) : null}
        {rest.map((cell, i) =>
          cell.label ? (
            <div
              key={i}
              className="flex items-center justify-between gap-3 text-[12.5px]"
            >
              <span className="text-ink-6 flex-none text-[10.5px] font-bold tracking-[.06em] uppercase">
                {cell.label}
              </span>
              <span className="min-w-0 text-right">{cell.content}</span>
            </div>
          ) : (
            <div key={i}>{cell.content}</div>
          ),
        )}
      </div>
    </>
  );

  if (onClick && !containsControls) {
    return (
      <button type="button" onClick={onClick} className={cn(shared, "w-full")}>
        {body}
      </button>
    );
  }

  if (onClick) {
    return (
      <div role="row" onClick={onClick} className={shared}>
        {body}
      </div>
    );
  }

  return (
    <div role="row" className={shared}>
      {body}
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
