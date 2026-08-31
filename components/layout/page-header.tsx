import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActingAsPicker } from "./acting-as-picker";
import { SidebarToggle } from "./sidebar-toggle";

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
    <header className="border-line sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b bg-[rgba(14,14,17,.92)] px-4 py-3 backdrop-blur-[14px] sm:flex-nowrap sm:gap-5 sm:px-6 sm:py-[14px] lg:px-[30px]">
      <SidebarToggle />

      <div className="min-w-0 flex-1">
        {breadcrumb ? (
          <Link
            href={breadcrumb.href}
            className="text-ink-4 mb-[3px] flex items-center gap-[5px] text-[12.5px] font-medium transition-colors hover:text-ink"
          >
            ← {breadcrumb.label}
          </Link>
        ) : null}
        <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-[11px]">
          <h1 className="font-display m-0 flex-none text-[19px] font-bold tracking-[-.01em] whitespace-nowrap sm:text-[23px]">
            {title}
          </h1>
          {subtitle ? (
            <span className="text-ink-5 block overflow-hidden text-[11.5px] text-ellipsis whitespace-nowrap sm:text-[13px]">
              {subtitle}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex w-full flex-none items-center gap-2 sm:w-auto sm:gap-[10px]">
        <ActingAsPicker />
        <Link
          href="/initialize"
          className="bg-accent hover:bg-accent-hover rounded-[var(--radius-field)] px-3 py-2 text-[12.5px] font-semibold whitespace-nowrap text-white transition-colors sm:px-[15px] sm:py-[9px] sm:text-[13px]"
        >
          <span className="sm:hidden">Initialize</span>
          <span className="hidden sm:inline">Initialize service</span>
        </Link>
      </div>
    </header>
  );
}
