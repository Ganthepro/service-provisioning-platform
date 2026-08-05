import Link from "next/link";

export default function NotFound() {
  return (
    <main className="bg-canvas flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="font-mono text-ink-6 text-xs font-bold tracking-[.09em] uppercase">
        404
      </span>
      <h1 className="font-display m-0 text-2xl font-bold">Page not found</h1>
      <p className="text-ink-5 m-0 max-w-[420px] text-[13.5px] leading-[1.55]">
        That route is not part of the provisioning console.
      </p>
      <Link
        href="/"
        className="bg-accent hover:bg-accent-hover mt-2 rounded-[var(--radius-field)] px-[15px] py-[9px] text-[13px] font-semibold text-white transition-colors"
      >
        Back to the dashboard
      </Link>
    </main>
  );
}
