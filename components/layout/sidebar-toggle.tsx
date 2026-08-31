"use client";

import { useUiStore } from "@/lib/store/ui.store";

/**
 * Hamburger trigger for the off-canvas sidebar drawer, shown below `md`.
 *
 * Split out as its own client island — like `ActingAsPicker` — so
 * `PageHeader` can stay a server component; only this button needs the
 * Zustand store.
 */
export function SidebarToggle() {
  const toggle = useUiStore((state) => state.toggleSidebar);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle navigation"
      aria-controls="app-sidebar"
      className="text-ink-2 border-line-4 flex size-9 flex-none items-center justify-center rounded-[var(--radius-control)] border bg-white/5 transition-colors hover:bg-white/10 md:hidden"
    >
      <span aria-hidden className="flex flex-col gap-[3px]">
        <span className="h-[1.5px] w-4 bg-current" />
        <span className="h-[1.5px] w-4 bg-current" />
        <span className="h-[1.5px] w-4 bg-current" />
      </span>
    </button>
  );
}
