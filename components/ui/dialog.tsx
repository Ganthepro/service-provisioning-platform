"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  /** Submit button, cancel button and the endpoint hint. */
  footer: ReactNode;
  /**
   * Overrides the default `max-w-[520px]` — for content that needs more
   * room than a form, e.g. the pod log viewer. Merged last via `cn()`, so it
   * wins over the defaults through `tailwind-merge`; every existing call
   * site passes nothing and keeps today's 520px behavior.
   */
  contentClassName?: string;
}

/**
 * The console's modal shell. Radix handles the focus trap, scroll lock,
 * escape-to-close and `aria-labelledby`/`describedby` wiring; the visual
 * treatment is the design's.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  contentClassName,
}: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-80 bg-[rgba(6,6,9,.72)] backdrop-blur-[6px]" />
        <DialogPrimitive.Content
          className={cn(
            "bg-surface border-line-3 fixed top-1/2 left-1/2 z-90 w-[calc(100%-56px)] max-w-[520px] -translate-x-1/2 -translate-y-1/2",
            "max-h-[88vh] overflow-y-auto rounded-[var(--radius-modal)] border",
            "animate-[var(--animate-rise-fast)]",
            contentClassName,
          )}
        >
          <div className="flex items-start justify-between gap-[14px] px-6 pt-[22px]">
            <div className="min-w-0">
              <DialogPrimitive.Title className="font-display m-0 text-xl font-semibold">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="text-ink-5 mt-[6px] mb-0 text-[12.5px] leading-[1.5]">
                  {description}
                </DialogPrimitive.Description>
              ) : null}
            </div>
            <DialogPrimitive.Close
              aria-label="Close"
              className="text-ink-3 size-7 flex-none cursor-pointer rounded-[var(--radius-control-sm)] border-none bg-white/6 text-[13px] transition-colors hover:bg-white/12 hover:text-white"
            >
              ✕
            </DialogPrimitive.Close>
          </div>

          <div className="px-6 pt-5">{children}</div>

          <div className="flex items-center gap-[10px] px-6 py-[22px]">
            {footer}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Monospace endpoint hint pinned to the right of a modal footer. */
export function EndpointHint({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-ink-6 ml-auto text-right text-[11px]">
      {children}
    </span>
  );
}
