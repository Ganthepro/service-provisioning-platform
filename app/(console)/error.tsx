"use client";

import { PageBody } from "@/components/layout/page-body";
import { ErrorState } from "@/components/ui/states";

/**
 * Route-level error boundary.
 *
 * `unstable_retry` re-fetches and re-renders the boundary's children, which is
 * what the design's Retry button means; `reset` only clears the error state
 * without re-running the request.
 */
export default function ConsoleError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  return (
    <PageBody className="pt-[92px]">
      <ErrorState
        status="500 Internal Error"
        messages={[
          error.message || "Something went wrong rendering this screen.",
          ...(error.digest ? [`digest: ${error.digest}`] : []),
        ]}
        onRetry={() => unstable_retry()}
      />
    </PageBody>
  );
}
