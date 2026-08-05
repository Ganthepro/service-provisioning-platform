"use client";

import { useCallback, useState } from "react";
import { isApiError, type ApiError } from "@/lib/api/client";

/**
 * A minimal async-action runner: enough to drive a submit button and surface a
 * failure, and nothing more. Forms use Formik's own `isSubmitting` instead —
 * this is for actions with no fields, like the delete confirmations.
 *
 * The state updates happen inside an event handler, never synchronously in an
 * effect body, so this stays clear of `react-hooks/set-state-in-effect`.
 */
export interface Mutation<TArgs extends unknown[], TResult> {
  mutate: (...args: TArgs) => Promise<TResult>;
  isPending: boolean;
  error: ApiError | Error | undefined;
  reset: () => void;
}

export function useAsyncAction<TArgs extends unknown[], TResult>(
  action: (...args: TArgs) => Promise<TResult>,
): Mutation<TArgs, TResult> {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<ApiError | Error | undefined>(undefined);

  const mutate = useCallback(
    async (...args: TArgs) => {
      setIsPending(true);
      setError(undefined);
      try {
        const result = await action(...args);
        setIsPending(false);
        return result;
      } catch (caught) {
        setIsPending(false);
        setError(
          isApiError(caught) || caught instanceof Error
            ? caught
            : new Error("The request could not be completed."),
        );
        // Rethrown so callers can map field errors — every caller must catch.
        throw caught;
      }
    },
    [action],
  );

  const reset = useCallback(() => {
    setIsPending(false);
    setError(undefined);
  }, []);

  return { mutate, isPending, error, reset };
}
