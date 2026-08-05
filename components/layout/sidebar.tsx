"use client";

import { useQuery } from "@tanstack/react-query";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import {
  jobCountOptions,
  microserviceLookupOptions,
  templateLookupOptions,
  userLookupOptions,
} from "@/lib/api/queries";
import { API_BASE_URL } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import { jobTypeToken } from "@/lib/design/job-type";
import { useTriggerModal } from "@/features/triggers/trigger-modal-provider";
import { ListStateSwitcher } from "./list-state-switcher";

interface NavItem {
  href: Route;
  label: string;
  dot: string;
  count?: number;
  /** Detail routes keep their parent list highlighted. */
  match: (pathname: string) => boolean;
}

export function Sidebar() {
  const pathname = usePathname();
  const { open } = useTriggerModal();

  const services = useQuery(microserviceLookupOptions());
  const jobs = useQuery(jobCountOptions());
  const templates = useQuery(templateLookupOptions());
  const users = useQuery(userLookupOptions());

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
      count: services.data?.meta.total,
      match: (p) => p.startsWith("/microservices"),
    },
    {
      href: "/jobs",
      label: "Jobs",
      dot: "var(--color-success)",
      count: jobs.data?.meta.total,
      match: (p) => p.startsWith("/jobs"),
    },
    {
      href: "/templates",
      label: "Templates",
      dot: "var(--color-pending)",
      count: templates.data?.meta.total,
      match: (p) => p.startsWith("/templates"),
    },
    {
      href: "/users",
      label: "Users",
      dot: "var(--color-env-prod)",
      count: users.data?.meta.total,
      match: (p) => p.startsWith("/users"),
    },
  ];

  return (
    <aside className="bg-sidebar border-line sticky top-0 flex h-screen w-60 flex-none flex-col border-r">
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
        {process.env.NODE_ENV !== "production" ? (
          <Suspense fallback={null}>
            <ListStateSwitcher />
          </Suspense>
        ) : null}
        <div className="font-mono text-ink-7 mt-[11px] text-[10.5px] break-all">
          {API_BASE_URL}
        </div>
      </div>
    </aside>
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
