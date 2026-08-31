"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useJobs } from "@/lib/hooks/use-jobs";
import {
  MICROSERVICE_LOOKUP_QUERY,
  useMicroservices,
} from "@/lib/hooks/use-microservices";
import {
  TEMPLATE_LOOKUP_QUERY,
  useTemplates,
} from "@/lib/hooks/use-templates";
import { USER_LOOKUP_QUERY, useUsers } from "@/lib/hooks/use-users";
import { cn } from "@/lib/cn";
import { jobTypeToken } from "@/lib/design/job-type";
import { useUiStore } from "@/lib/store/ui.store";

interface NavItem {
  href: Route;
  label: string;
  dot: string;
  count?: number;
  /** Detail routes keep their parent list highlighted. */
  match: (pathname: string) => boolean;
}

export function Sidebar({
  /**
   * Passed down rather than read here: this is a Client Component, so during
   * SSR it has no access to the injected config and would render the fallback,
   * mismatching what hydration then produces.
   */
  upstreamUrl,
}: {
  upstreamUrl: string;
}) {
  const pathname = usePathname();
  const open = useUiStore((state) => state.openModal);
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const closeSidebar = useUiStore((state) => state.closeSidebar);

  // Navigating away always closes the drawer — it would otherwise stay open
  // (and scroll-locked) over the newly-loaded page.
  useEffect(() => {
    closeSidebar();
  }, [pathname, closeSidebar]);

  // Escape-to-close and a scroll lock, only while the drawer is open.
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeSidebar();
    };
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [sidebarOpen, closeSidebar]);

  const services = useMicroservices(MICROSERVICE_LOOKUP_QUERY);
  // `poll: false` — a count must never start a polling timer.
  const jobs = useJobs({ limit: 1 }, { poll: false });
  const templates = useTemplates(TEMPLATE_LOOKUP_QUERY);
  const users = useUsers(USER_LOOKUP_QUERY);

  const navItems: NavItem[] = [
    {
      href: "/",
      label: "Dashboard",
      dot: "var(--color-accent)",
      match: (p) => p === "/",
    },
    {
      href: "/microservices",
      label: "Microservices",
      dot: "var(--color-info)",
      count: services.meta?.total,
      match: (p) => p.startsWith("/microservices"),
    },
    {
      href: "/jobs",
      label: "Jobs",
      dot: "var(--color-success)",
      count: jobs.meta?.total,
      match: (p) => p.startsWith("/jobs"),
    },
    {
      href: "/templates",
      label: "Templates",
      dot: "var(--color-pending)",
      count: templates.meta?.total,
      match: (p) => p.startsWith("/templates"),
    },
    {
      href: "/pods",
      label: "Pods",
      dot: "var(--color-danger)",
      // No count: a cluster-wide pod count isn't cheaply available without
      // picking a namespace first, same reason Dashboard has none.
      match: (p) => p.startsWith("/pods"),
    },
    {
      href: "/users",
      label: "Users",
      dot: "var(--color-env-prod)",
      count: users.meta?.total,
      match: (p) => p.startsWith("/users"),
    },
  ];

  return (
    <>
      {sidebarOpen ? (
        <div
          aria-hidden
          onClick={closeSidebar}
          className="fixed inset-0 z-40 bg-[rgba(6,6,9,.6)] md:hidden"
        />
      ) : null}
      <aside
        id="app-sidebar"
        className={cn(
          "bg-sidebar border-line fixed inset-y-0 left-0 z-50 flex h-screen w-60 flex-none flex-col border-r",
          "-translate-x-full transition-transform duration-200 ease-out",
          "md:sticky md:top-0 md:translate-x-0 md:transition-none",
          sidebarOpen && "translate-x-0",
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-[11px] px-5 pt-[22px] pb-[18px]"
        >
          <span
            aria-hidden
            className="bg-accent flex size-[30px] flex-none items-center justify-center rounded-[8px]"
          >
            <span className="size-[9px] rounded-[2px] bg-white" />
          </span>
          <span className="min-w-0">
            <span className="font-display block text-[16.5px] leading-[1.15] font-bold tracking-[-.01em]">
              Provisioning
            </span>
            <span className="text-ink-5 block text-[11px] tracking-[.04em] uppercase">
              Console
            </span>
          </span>
        </Link>

        <nav aria-label="Sections" className="flex flex-col gap-[2px] px-3 py-1">
          {navItems.map((item) => {
            const active = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex w-full items-center gap-[10px] rounded-[var(--radius-control)] px-[11px] py-[9px] text-[13.5px] transition-colors",
                  active
                    ? "bg-accent/16 text-ink font-semibold"
                    : "text-ink-3 font-medium hover:bg-white/6",
                )}
              >
                <span
                  aria-hidden
                  className="size-[7px] flex-none rounded-[2px]"
                  style={{ background: item.dot }}
                />
                <span className="min-w-0 flex-1">{item.label}</span>
                <span className="font-mono text-ink-5 text-[11.5px]">
                  {item.count ?? ""}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="bg-line mx-5 my-4 h-px" />

        <div className="px-3">
          <div className="text-ink-6 px-[11px] pb-[9px] text-[10.5px] font-bold tracking-[.09em] uppercase">
            Trigger a job
          </div>
          <div className="flex flex-col gap-[2px]">
            <TriggerLink tag="init" label="Initialize service" href="/initialize" />
            <TriggerButton
              tag="build"
              label="Build a version"
              onClick={() => open({ kind: "build" })}
            />
            <TriggerButton
              tag="deploy"
              label="Deploy a version"
              onClick={() => open({ kind: "deploy" })}
            />
            <TriggerButton
              tag="destroy"
              label="Destroy a service"
              onClick={() => open({ kind: "destroy" })}
            />
          </div>
        </div>

        <div className="mt-auto p-[14px]">
          <div className="font-mono text-ink-7 text-[10.5px] break-all">
            {upstreamUrl}
          </div>
        </div>
      </aside>
    </>
  );
}

const TRIGGER_ROW =
  "flex w-full items-center gap-[10px] rounded-[var(--radius-control)] px-[11px] py-2 text-left text-[13px] text-ink-2 transition-colors hover:bg-white/6 hover:text-ink";

function TriggerTag({ tag }: { tag: "init" | "build" | "deploy" | "destroy" }) {
  // "init" is the sidebar's shorthand for the initialize job type.
  const token = jobTypeToken(tag === "init" ? "initialize" : tag);
  return (
    <span
      className="font-mono w-[62px] flex-none rounded-[var(--radius-chip)] px-[6px] py-[2px] text-center text-[11px] font-semibold"
      style={{ color: token.color, background: token.background }}
    >
      {tag}
    </span>
  );
}

function TriggerLink({
  tag,
  label,
  href,
}: {
  tag: "init";
  label: string;
  href: Route;
}) {
  return (
    <Link href={href} className={TRIGGER_ROW}>
      <TriggerTag tag={tag} />
      <span>{label}</span>
    </Link>
  );
}

function TriggerButton({
  tag,
  label,
  onClick,
}: {
  tag: "build" | "deploy" | "destroy";
  label: string;
  onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className={cn(TRIGGER_ROW, "cursor-pointer border-none bg-transparent")}>
      <TriggerTag tag={tag} />
      <span>{label}</span>
    </button>
  );
}
