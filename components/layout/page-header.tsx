import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActingAsPicker } from "./acting-as-picker";

/**
 * The sticky bar at the top of every screen.
 *
 * It lives with the page rather than the layout on purpose: Next 16 layouts
 * never receive `searchParams` and do not re-render on navigation, so a
 * layout-owned title would go stale. Detail pages also need fetched data for
 * their title, which only the page has.
 */
export function PageHeader({
  title,
  subtitle,
  breadcrumb,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  breadcrumb?: { href: Route; label: string };
}) {
  return (
    <header className="border-line sticky top-0 z-30 flex items-center gap-5 border-b bg-[rgba(14,14,17,.92)] px-[30px] py-[14px] backdrop-blur-[14px]">
      <div className="min-w-0 flex-1">
        {breadcrumb ? (
          <Link
            href={breadcrumb.href}
            className="text-ink-4 mb-[3px] flex items-center gap-[5px] text-[12.5px] font-medium transition-colors hover:text-ink"
          >
            ← {breadcrumb.label}
          </Link>
        ) : null}
        <div className="flex min-w-0 items-center gap-[11px]">
          <h1 className="font-display m-0 flex-none text-[23px] font-bold tracking-[-.01em] whitespace-nowrap">
            {title}
          </h1>
          {subtitle ? (
            <span className="text-ink-5 overflow-hidden text-[13px] text-ellipsis whitespace-nowrap">
              {subtitle}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-none items-center gap-[10px]">
        <ActingAsPicker />
        <Link
          href="/initialize"
          className="bg-accent hover:bg-accent-hover rounded-[var(--radius-field)] px-[15px] py-[9px] text-[13px] font-semibold whitespace-nowrap text-white transition-colors"
        >
          Initialize service
        </Link>
      </div>
    </header>
  );
}
