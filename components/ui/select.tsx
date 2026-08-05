"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { cn } from "@/lib/cn";

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  /** Label for the option representing "no filter"; rendered with value "". */
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  contentClassName?: string;
  /** Radix cannot hold an empty-string item value, so it is mapped to this. */
  emptyValue?: string;
}

const ALL = "__all__";

/**
 * Accessible replacement for the design's native `<select>`, keeping its
 * styling. Empty-string values are used throughout the console to mean "no
 * filter", which Radix reserves, so they are mapped through a sentinel.
 */
export function Select({
  value,
  onValueChange,
  options,
  ariaLabel,
  className,
  contentClassName,
}: SelectProps) {
  return (
    <SelectPrimitive.Root
      value={value === "" ? ALL : value}
      onValueChange={(next) => onValueChange(next === ALL ? "" : next)}
    >
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn(
          "bg-surface border-line-3 text-ink-1 flex cursor-pointer items-center gap-2 rounded-[var(--radius-field)] border",
          "px-3 py-[10px] text-[13px] whitespace-nowrap transition-colors hover:bg-white/6",
          className,
        )}
      >
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon className="text-ink-5 text-[10px]">
          ▾
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          className={cn(
            "bg-surface border-line-4 z-100 overflow-hidden rounded-[var(--radius-field)] border shadow-[0_18px_44px_rgba(0,0,0,.5)]",
            "max-h-[280px] min-w-[var(--radix-select-trigger-width)]",
            contentClassName,
          )}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value || ALL}
                value={option.value === "" ? ALL : option.value}
                className={cn(
                  "text-ink-2 relative flex cursor-pointer items-center rounded-[var(--radius-control-sm)] px-[10px] py-2 text-[13px]",
                  "outline-none select-none",
                  "data-[highlighted]:bg-white/6 data-[highlighted]:text-ink",
                  "data-[state=checked]:text-accent-soft-hover data-[state=checked]:bg-accent/16",
                )}
              >
                <SelectPrimitive.ItemText>
                  {option.label}
                </SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
