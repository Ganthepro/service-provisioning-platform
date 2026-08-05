"use client";

import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

export interface PickerOption {
  value: string;
  label: string;
  /** Secondary line — a repository URL, or the service's template. */
  sub?: string;
}

export interface FilterPickerProps {
  options: readonly PickerOption[];
  value: string;
  onChange: (value: string) => void;
  filterPlaceholder: string;
  emptyMessage: string;
  ariaLabel: string;
  /** Height of the scrolling list; the design uses 196px / 152px. */
  maxHeightClassName?: string;
  monoLabel?: boolean;
}

/**
 * The design's searchable radio list: a filter field above a scrollable set of
 * single-select rows. Used for picking a template on `/initialize` and a
 * microservice inside the trigger modals — never free-text id entry.
 */
export function FilterPicker({
  options,
  value,
  onChange,
  filterPlaceholder,
  emptyMessage,
  ariaLabel,
  maxHeightClassName = "max-h-[196px]",
  monoLabel = false,
}: FilterPickerProps) {
  const [filter, setFilter] = useState("");
  const groupId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  // The trigger modals open with a service already chosen; without this it
  // sits selected but scrolled out of the 152px viewport.
  useEffect(() => {
    if (!value) return;
    listRef.current
      ?.querySelector('[aria-checked="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [value, options]);

  const needle = filter.trim().toLowerCase();
  const visible = needle
    ? options.filter(
        (o) =>
          o.label.toLowerCase().includes(needle) ||
          (o.sub ?? "").toLowerCase().includes(needle),
      )
    : options;

  return (
    <div className="bg-canvas border-line-4 overflow-hidden rounded-[var(--radius-field)] border">
      <div className="border-line-2 flex items-center gap-2 border-b px-3">
        <span aria-hidden className="text-ink-6 text-[13px]">
          ⌕
        </span>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={filterPlaceholder}
          aria-label={filterPlaceholder}
          aria-controls={groupId}
          className="text-ink placeholder:text-ink-6 min-w-0 flex-1 border-none bg-transparent py-[10px] text-[13px] [&::-webkit-search-cancel-button]:appearance-none"
        />
      </div>

      <div
        id={groupId}
        ref={listRef}
        role="radiogroup"
        aria-label={ariaLabel}
        className={cn("overflow-y-auto", maxHeightClassName)}
      >
        {visible.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(option.value)}
              className={cn(
                "flex w-full cursor-pointer items-center gap-[11px] border-none border-b border-b-white/5 px-[13px] py-[11px] text-left transition-colors",
                selected ? "bg-accent/12" : "bg-transparent hover:bg-white/5",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "size-[15px] flex-none rounded-full border-2",
                  selected
                    ? "border-accent bg-accent"
                    : "border-white/22 bg-transparent",
                )}
              />
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "text-ink block text-[13.5px] font-semibold",
                    monoLabel && "font-mono",
                  )}
                >
                  {option.label}
                </span>
                {option.sub ? (
                  <span className="font-mono text-ink-5 mt-[2px] block overflow-hidden text-[11.5px] text-ellipsis whitespace-nowrap">
                    {option.sub}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}

        {visible.length === 0 ? (
          <div className="text-ink-5 p-[22px] text-center text-[12.5px]">
            {emptyMessage}
          </div>
        ) : null}
      </div>
    </div>
  );
}
