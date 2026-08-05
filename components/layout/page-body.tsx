import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** The content column every screen renders into, below the sticky header. */
export function PageBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <main
      className={cn(
        "w-full max-w-[1360px] flex-1 px-[30px] pt-[26px] pb-[70px]",
        className,
      )}
    >
      {children}
    </main>
  );
}

/** Wrapper carrying the design's entrance animation. */
export function Rise({ children }: { children: ReactNode }) {
  return <div className="animate-[var(--animate-rise)]">{children}</div>;
}
