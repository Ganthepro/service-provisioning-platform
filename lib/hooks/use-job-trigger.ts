"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { TriggeredJob } from "@/lib/api/types";
import { invalidateJobs, useJobStore } from "@/lib/store/job.store";
import { invalidateMicroservices } from "@/lib/store/microservice.store";
import { notify } from "@/lib/store/ui.store";

/**
 * What happens after any of the four job triggers succeeds.
 *
 * The trigger response is the only place the per-type fields ever appear, so
 * it is stashed in the store before navigating — that is what lets the detail
 * page show `targetEnv`/`version`/`digest` for a job you just created, where a
 * plain GET has no such rows to show at all.
 */
export function useJobTrigger() {
  const router = useRouter();
  const remember = useJobStore((state) => state.rememberTriggered);

  return useCallback(
    (job: TriggeredJob, message: string) => {
      remember(job);
      // A trigger can create or destroy a microservice, so both lists move.
      invalidateJobs();
      invalidateMicroservices();
      notify(message);
      router.push(`/jobs/${job._id}` as Route);
    },
    [remember, router],
  );
}
