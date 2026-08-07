import { Sidebar } from "@/components/layout/sidebar";
import { serverRuntimeConfig } from "@/lib/api/server-config";

/**
 * The console shell. Deliberately holds no page-specific state — the sticky
 * header is rendered by each page (see `components/layout/page-header.tsx`).
 *
 * Reading the environment here is a genuine per-request read: the root layout
 * has already called `connection()`, so this never runs during prerendering.
 */
export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-canvas flex min-h-screen">
      <Sidebar upstreamUrl={serverRuntimeConfig().apiBaseUrl} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
