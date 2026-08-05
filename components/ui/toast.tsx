"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface ToastContextValue {
  /** Show a transient confirmation at the bottom of the screen. */
  notify: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VISIBLE_MS = 3_800;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notify = useCallback((next: string) => {
    setMessage(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), VISIBLE_MS);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      {/* aria-live so the confirmation is announced, not just seen. */}
      <div
        role="status"
        aria-live="polite"
        // Above the modal layer, so a confirmation raised by a dialog is
        // visible in the moment before the dialog closes.
        className="pointer-events-none fixed bottom-6 left-1/2 z-100 -translate-x-1/2"
      >
        {message ? (
          <div className="bg-surface-raised border-line-5 flex animate-[var(--animate-rise)] items-center gap-[11px] rounded-xl border px-[18px] py-[13px] shadow-[0_18px_44px_rgba(0,0,0,.5)]">
            <span
              aria-hidden
              className="text-success flex size-[18px] flex-none items-center justify-center rounded-full bg-[rgb(62_207_142_/_0.18)] text-[10px] font-extrabold"
            >
              ✓
            </span>
            <span className="text-ink text-[13px]">{message}</span>
          </div>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
