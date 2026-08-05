import { Sidebar } from "@/components/layout/sidebar";

/**
 * The console shell. Deliberately holds no page-specific state — the sticky
 * header is rendered by each page (see `components/layout/page-header.tsx`).
 */
export default function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-canvas flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
