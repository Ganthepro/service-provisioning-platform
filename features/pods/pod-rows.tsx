"use client";

import { PodPhaseBadge } from "@/components/ui/badge";
import { DataGridHeader, DataGridRow } from "@/components/ui/data-grid";
import { RelativeTime } from "@/components/ui/relative-time";
import type { Pod } from "@/lib/api/types";

/**
 * Pod table layout shared by every pod list in the console — the
 * microservice-scoped panel (`features/microservices/pods-panel.tsx`) and
 * the cluster-wide `/pods` page both render the exact same columns.
 */

export const POD_COLUMNS =
  "minmax(220px,1.6fr) 96px 66px 74px minmax(110px,1fr) 110px 70px";
export const POD_MIN_WIDTH = 720;

// Single source of truth for both the desktop header text and each row's
// mobile card labels — see `DataGridCell`.
export const POD_COLUMN_LABELS = [
  "Name",
  "Phase",
  "Ready",
  "Restarts",
  "Node",
  "Started",
  "",
] as const;

export function PodRowsHeader({ className }: { className?: string }) {
  return (
    <DataGridHeader
      columns={POD_COLUMNS}
      minWidth={POD_MIN_WIDTH}
      className={className}
      labels={[...POD_COLUMN_LABELS]}
    />
  );
}

export function PodRows({
  pods,
  onViewLogs,
}: {
  pods: readonly Pod[];
  onViewLogs: (pod: Pod) => void;
}) {
  return (
    <>
      {pods.map((pod) => (
        <DataGridRow
          key={pod.name}
          columns={POD_COLUMNS}
          minWidth={POD_MIN_WIDTH}
          className="text-[12.5px]"
          cells={[
            {
              label: POD_COLUMN_LABELS[0],
              primary: true,
              content: (
                <span className="font-mono break-all">{pod.name}</span>
              ),
            },
            {
              label: POD_COLUMN_LABELS[1],
              leading: true,
              content: <PodPhaseBadge phase={pod.phase} />,
            },
            {
              label: POD_COLUMN_LABELS[2],
              content: <span className="font-mono">{pod.ready}</span>,
            },
            { label: POD_COLUMN_LABELS[3], content: pod.restarts },
            { label: POD_COLUMN_LABELS[4], content: pod.nodeName ?? "—" },
            {
              label: POD_COLUMN_LABELS[5],
              content: pod.startedAt ? (
                <RelativeTime iso={pod.startedAt} />
              ) : (
                "—"
              ),
            },
            {
              label: "",
              content: (
                <button
                  type="button"
                  onClick={() => onViewLogs(pod)}
                  className="text-accent-soft hover:text-accent-soft-hover text-[11.5px] font-semibold"
                >
                  Logs
                </button>
              ),
            },
          ]}
        />
      ))}
    </>
  );
}
