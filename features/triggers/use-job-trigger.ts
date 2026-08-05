"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import type { Route } from "next";
import { useToast } from "@/components/ui/toast";
import { isApiError } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/queries";
import type { JobResponseDto } from "@/lib/api/types";

/** Turn any thrown value into the list of lines the error panels render. */
export function toMessages(error: unknown): string[] {
  if (isApiError(error)) return error.messages;
  if (error instanceof Error) return [error.message];
  return ["The request could not be completed."];
}

/**
 * Shared plumbing for the four job triggers: validate client-side first, POST,
 * then invalidate everything the new job touches and land the operator on its
 * detail page so the status is immediately visible.
 */
export function useJobTrigger(
  trigger: () => Promise<JobResponseDto>,
  {
    successMessage,
    onSuccess,
  }: {
    successMessage: (job: JobResponseDto) => string;
    /** Dismiss the surrounding modal before navigating away. */
    onSuccess?: () => void;
  },
) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { notify } = useToast();
  const [errors, setErrors] = useState<string[]>([]);

  const mutation = useMutation({
    mutationFn: trigger,
    onSuccess: (job) => {
      setErrors([]);
      // A trigger can create or destroy a microservice, so both lists move.
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.microservices,
      });
      onSuccess?.();
      notify(successMessage(job));
      router.push(`/jobs/${job._id}` as Route);
    },
    onError: (error) => setErrors(toMessages(error)),
  });

  const submit = useCallback(
    (clientErrors: string[]) => {
      if (mutation.isPending) return;
      if (clientErrors.length > 0) {
        setErrors(clientErrors);
        return;
      }
      setErrors([]);
      mutation.mutate();
    },
    [mutation],
  );

  return { submit, errors, isPending: mutation.isPending };
}
