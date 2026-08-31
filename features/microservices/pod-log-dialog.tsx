"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { Environment } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { type LogConnectionState, usePodLogs } from "@/lib/hooks/use-pod-logs";

const STATE_LABEL: Record<LogConnectionState, string> = {
  connecting: "Connecting…",
  open: "Live",
  error: "Reconnecting…",
  closed: "Closed",
};

/**
 * Realtime log viewer for one pod. Mounted only while `logTarget` is set on
 * the parent panel — mount/unmount is what ties the `EventSource`'s
 * lifecycle (owned by `usePodLogs`) to the dialog actually being open.
 */
export function PodLogDialog({
  namespace,
  podName,
  defaultContainerName,
  onOpenChange,
}: {
  namespace: Environment;
  podName: string;
  defaultContainerName: string;
  onOpenChange: (open: boolean) => void;
}) {
  const [containerName, setContainerName] = useState(defaultContainerName);
  const { lines, state } = usePodLogs({ namespace, podName, containerName });
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [lines]);

  return (
    <Dialog
      open
      onOpenChange={onOpenChange}
      title={podName}
      description={`GET /api/kubernetes/pods/${namespace}/${podName}/${containerName}/logs`}
      contentClassName="max-w-[880px] w-[calc(100%-32px)] max-h-[82vh]"
      footer={
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          Close
        </Button>
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="text-ink-5 flex items-center gap-[6px] text-[11.5px]">
          Container
          <input
            value={containerName}
            onChange={(e) => setContainerName(e.target.value)}
            placeholder="e.g. vault-agent, istio-proxy"
            className="font-mono bg-white/6 text-ink rounded-[var(--radius-control-sm)] px-2 py-1 text-[12px]"
          />
        </label>
        <span className="text-ink-6 text-[11px]">
          Defaults to the service name — sidecar container names aren&apos;t
          discoverable from the API, type one to switch.
        </span>
        <LiveIndicator state={state} />
      </div>

      <div
        ref={scrollRef}
        className="bg-[#0a0a0d] border-line-2 h-[52vh] overflow-y-auto rounded-[var(--radius-card)] border p-3 font-mono text-[11.5px] leading-[1.6] text-ink-2"
      >
        {lines.length === 0 ? (
          <div className="text-ink-6">Waiting for log output…</div>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="break-all whitespace-pre-wrap">
              {line}
            </div>
          ))
        )}
      </div>
    </Dialog>
  );
}

function LiveIndicator({ state }: { state: LogConnectionState }) {
  const live = state === "open" || state === "error";
  return (
    <span
      className={cn(
        "ml-auto flex items-center gap-[6px] text-[11px] font-semibold",
        state === "open" ? "text-success" : "text-ink-5",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-[6px] rounded-full",
          live && "animate-[var(--animate-pulse-soft)]",
        )}
        style={{
          background:
            state === "open" ? "var(--color-success)" : "var(--color-ink-5)",
        }}
      />
      {STATE_LABEL[state]}
    </span>
  );
}
