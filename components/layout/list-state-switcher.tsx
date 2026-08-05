"use client";

import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { cn } from "@/lib/cn";
import { patchSearchParams, type ListState } from "@/lib/search-params";

const STATES: ListState[] = ["loaded", "loading", "empty", "error"];

/**
 * Development-only affordance carried over from the design: force any list
 * screen into its loading, empty or error rendering without having to break
 * the API. Rendered inside a Suspense boundary because `useSearchParams`
 * suspends during a static render.
 */
export function ListStateSwitcher() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const current = (searchParams.get("state") as ListState) ?? "loaded";

  function select(state: ListState) {
    const query = patchSearchParams(searchParams.toString(), {
      state: state === "loaded" ? undefined : state,
      page: undefined,
    });
    router.replace(`${pathname}${query ? `?${query}` : ""}` as Route);
  }

  return (
    <div className="bg-surface border-line-2 rounded-[var(--radius-field-lg)] border px-3 py-[11px]">
      <div className="text-ink-6 mb-[9px] text-[10.5px] font-bold tracking-[.09em] uppercase">
        List state
      </div>
      <div className="flex flex-wrap gap-[5px]">
        {STATES.map((state) => (
          <button
            key={state}
            type="button"
            aria-pressed={current === state}
            onClick={() => select(state)}
            className={cn(
              "cursor-pointer rounded-[var(--radius-pill)] border px-[9px] py-1 text-[11px] font-semibold transition-colors",
              current === state
                ? "border-accent/50 bg-accent/20 text-accent-soft-hover"
                : "text-ink-4 border-white/10 bg-white/4 hover:bg-white/8",
            )}
          >
            {state}
          </button>
        ))}
      </div>
      <div className="text-ink-6 mt-[9px] text-[11px] leading-[1.45]">
        Preview the loading, empty and error states every list has to handle.
      </div>
    </div>
  );
}
