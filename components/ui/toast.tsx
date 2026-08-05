"use client";

import { useUiStore } from "@/lib/store/ui.store";

/**
 * The bottom-centre confirmation. Reads the store directly — no provider, and
 * no context read in every component that wants to raise one.
 *
 * `useToast` is kept as a thin wrapper so call sites read the same as before.
 */
export function useToast() {
  const notify = useUiStore((state) => state.notify);
  return { notify };
}

export function ToastHost() {
  const toast = useUiStore((state) => state.toast);

  return (
    // aria-live so the confirmation is announced, not just seen.
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 left-1/2 z-100 -translate-x-1/2"
    >
      {toast ? (
        <div className="bg-surface-raised border-line-5 flex animate-[var(--animate-rise)] items-center gap-[11px] rounded-xl border px-[18px] py-[13px] shadow-[0_18px_44px_rgba(0,0,0,.5)]">
          <span
            aria-hidden
            className="text-success flex size-[18px] flex-none items-center justify-center rounded-full bg-[rgb(62_207_142_/_0.18)] text-[10px] font-extrabold"
          >
            ✓
          </span>
          <span className="text-ink text-[13px]">{toast}</span>
        </div>
      ) : null}
    </div>
  );
}
