"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/ui/states";
import { ENVIRONMENTS, environmentColor } from "@/lib/design/environment";
import { usePodsForService } from "@/lib/hooks/use-pods";
import type { Environment } from "@/lib/api/types";
import { cn } from "@/lib/cn";
import { PodRows, PodRowsHeader } from "@/features/pods/pod-rows";
import { PodLogDialog } from "./pod-log-dialog";

/**
 * Pods for one microservice. The microservice record carries no
 * environment/namespace field, so the operator picks a namespace explicitly;
 * `serviceName` is then an exact server-side filter on `/kubernetes/pods`
 * (see `lib/store/pod.store.ts` and `docs/api-notes.md` §13).
 */
export function PodsPanel({ serviceName }: { serviceName: string }) {
  const [namespace, setNamespace] = useState<Environment | null>("dev");
  const [logTarget, setLogTarget] = useState<{
    podName: string;
    containerName: string;
  } | null>(null);

  const pods = usePodsForService(namespace, serviceName);

  return (
    <Card className="overflow-x-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-[13px]">
        <div className="min-w-0">
          <h2 className="font-display m-0 text-[17px] font-semibold">Pods</h2>
          <div className="font-mono text-ink-5 mt-[3px] text-[11.5px]">
            GET /api/kubernetes/pods?namespace={namespace ?? "…"}&serviceName=
            {serviceName}
          </div>
        </div>
        <div className="flex gap-[6px]">
          {ENVIRONMENTS.map((env) => (
            <button
              key={env}
              type="button"
              onClick={() => setNamespace(env)}
              className={cn(
                "rounded-[var(--radius-chip)] px-[10px] py-1 text-[11.5px] font-semibold transition-colors",
                namespace === env
                  ? "text-white"
                  : "text-ink-5 hover:text-ink-2",
              )}
              style={
                namespace === env
                  ? { background: environmentColor(env) }
                  : undefined
              }
            >
              {env}
            </button>
          ))}
        </div>
      </div>

      {namespace === null ? (
        <div className="text-ink-5 px-5 py-[34px] text-center text-[13px]">
          Choose a namespace above to look up this service&apos;s pods.
        </div>
      ) : pods.isLoading ? (
        <ListSkeleton rows={3} />
      ) : pods.isError && pods.error ? (
        <ErrorState
          status={pods.error.statusCode}
          messages={pods.error.messages}
          path={pods.error.path}
          onRetry={pods.refetch}
        />
      ) : pods.items.length === 0 ? (
        <EmptyState
          title="No pods found"
          body={`No pods found for "${serviceName}-${namespace}" in ${namespace}.`}
        />
      ) : (
        <>
          <PodRowsHeader className="border-t border-t-white/7" />
          <PodRows
            pods={pods.items}
            onViewLogs={(pod) =>
              setLogTarget({ podName: pod.name, containerName: `${serviceName}-${namespace}` })
            }
          />
        </>
      )}

      {logTarget && namespace ? (
        <PodLogDialog
          namespace={namespace}
          podName={logTarget.podName}
          defaultContainerName={logTarget.containerName}
          onOpenChange={(open) => {
            if (!open) setLogTarget(null);
          }}
        />
      ) : null}
    </Card>
  );
}
