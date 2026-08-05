import type { ReactNode } from "react";
import { Button } from "./button";

/** Shimmer placeholder rows, matching the design's skeleton widths. */
export function ListSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading"
      className="bg-surface border-line-2 overflow-hidden rounded-[var(--radius-card-lg)] border"
    >
      {Array.from({ length: rows }, (_, i) => i + 1).map((i) => (
        <div
          key={i}
          className="flex items-center gap-[14px] border-b border-b-white/5 px-5 py-4"
        >
          <div
            className="h-[11px] animate-[var(--animate-shimmer)] rounded-[var(--radius-pill)] bg-white/9"
            style={{ width: `${120 + (i % 3) * 40}px` }}
          />
          <div
            className="h-[11px] animate-[var(--animate-shimmer)] rounded-[var(--radius-pill)] bg-white/7"
            style={{ width: `${70 + (i % 4) * 26}px` }}
          />
          <div
            className="ml-auto h-[11px] animate-[var(--animate-shimmer)] rounded-[var(--radius-pill)] bg-white/6"
            style={{ width: `${54 + (i % 2) * 30}px` }}
          />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({
  title = "Nothing here yet",
  body = "The request succeeded and returned an empty page. Adjust the filters, or create the first record.",
}: {
  title?: string;
  body?: ReactNode;
}) {
  return (
    <div className="bg-surface border-line-5 rounded-[var(--radius-card-lg)] border border-dashed px-[30px] py-14 text-center">
      <div
        aria-hidden
        className="text-ink-6 mx-auto mb-4 flex size-11 items-center justify-center rounded-[12px] bg-white/5 text-[19px]"
      >
        ∅
      </div>
      <div className="font-display text-[19px] font-semibold">{title}</div>
      <div className="text-ink-5 mx-auto mt-[6px] max-w-[380px] text-[13.5px] leading-[1.55]">
        {body}
      </div>
    </div>
  );
}

/**
 * The single error rendering used by list views, forms and route error
 * boundaries. `messages` is always a list because the API sends an array when
 * several fields fail validation at once.
 */
export function ErrorState({
  status,
  messages,
  path,
  onRetry,
}: {
  status: string | number;
  messages: string[];
  path?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="border-danger/24 rounded-[var(--radius-card-lg)] border bg-[rgb(255_95_109_/_0.06)] px-[26px] py-6"
    >
      <div className="mb-[14px] flex items-center gap-[11px]">
        <span className="font-mono text-danger-soft rounded-[var(--radius-chip-lg)] bg-[rgb(255_95_109_/_0.14)] px-[9px] py-1 text-xs font-semibold">
          {status}
        </span>
        <span className="font-display text-lg font-semibold">
          Request failed
        </span>
      </div>
      {messages.map((message, i) => (
        <div key={i} className="text-danger-softer text-[13px] leading-[1.6]">
          {message}
        </div>
      ))}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        {onRetry ? (
          <Button variant="ghost" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : null}
        {path ? (
          <span className="font-mono text-ink-4 text-[11.5px]">{path}</span>
        ) : null}
      </div>
    </div>
  );
}

/** Inline validation summary shown above a form's submit row. */
export function ValidationSummary({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div
      role="alert"
      className="border-danger/24 mt-[18px] rounded-[var(--radius-field-lg)] border bg-[rgb(255_95_109_/_0.08)] px-[14px] py-3"
    >
      <div className="text-danger-soft mb-[7px] text-[11px] font-bold tracking-[.06em] uppercase">
        400 Bad Request
      </div>
      {messages.map((message, i) => (
        <div key={i} className="text-danger-softer text-[12.5px] leading-[1.55]">
          {message}
        </div>
      ))}
    </div>
  );
}
