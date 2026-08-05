"use client";

import type { PageMeta } from "@/lib/api/types";
import { cn } from "@/lib/cn";

/** Page controls driven entirely by the API's `meta` block. */
export function Pagination({
  meta,
  rowCount,
  onPageChange,
}: {
  meta: PageMeta;
  rowCount: number;
  onPageChange: (page: number) => void;
}) {
  if (meta.total === 0) return null;

  const from = rowCount ? (meta.currentPage - 1) * meta.pageSize + 1 : 0;
  const to = (meta.currentPage - 1) * meta.pageSize + rowCount;
  const pages = Array.from({ length: meta.lastPage }, (_, i) => i + 1);

  const atStart = meta.prevPage === null;
  const atEnd = meta.nextPage === null;

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex flex-wrap items-center justify-between gap-4"
    >
      <div className="text-ink-5 text-[12.5px]">
        Showing {from}–{to} of {meta.total} · page {meta.currentPage} of{" "}
        {meta.lastPage}
      </div>
      <div className="flex items-center gap-[6px]">
        <StepButton
          disabled={atStart}
          onClick={() => onPageChange(meta.prevPage ?? 1)}
        >
          Prev
        </StepButton>
        {pages.map((n) => (
          <button
            key={n}
            type="button"
            aria-current={n === meta.currentPage ? "page" : undefined}
            onClick={() => onPageChange(n)}
            className={cn(
              "font-mono min-w-8 cursor-pointer rounded-[var(--radius-control-sm)] border px-[9px] py-[7px] text-[12.5px] font-semibold transition-colors",
              n === meta.currentPage
                ? "border-accent/50 bg-accent/20 text-accent-soft-hover"
                : "text-ink-3 border-white/10 bg-white/4 hover:bg-white/8",
            )}
          >
            {n}
          </button>
        ))}
        <StepButton
          disabled={atEnd}
          onClick={() => onPageChange(meta.nextPage ?? meta.lastPage)}
        >
          Next
        </StepButton>
      </div>
    </nav>
  );
}

function StepButton({
  disabled,
  onClick,
  children,
}: {
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-[var(--radius-control-sm)] border border-white/12 px-3 py-[7px] text-[12.5px] font-semibold transition-colors",
        disabled
          ? "text-ink-7 cursor-not-allowed bg-white/2"
          : "text-ink-2 cursor-pointer bg-white/5 hover:bg-white/10",
      )}
    >
      {children}
    </button>
  );
}
