"use client";

import {
  isServer,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui/toast";
import { TriggerModalProvider } from "@/features/triggers/trigger-modal-provider";
import { ActingAsProvider } from "@/lib/acting-as";
import { isApiError } from "@/lib/api/client";

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Long enough that the RSC-provided initialData is not immediately
        // refetched on mount, short enough that navigating back to a list
        // still picks up changes made elsewhere.
        staleTime: 10_000,
        retry: (failureCount, error) => {
          // 4xx responses are the API telling us the request was wrong;
          // retrying cannot help.
          if (isApiError(error) && error.statusCode < 500) return false;
          return failureCount < 2;
        },
        refetchOnWindowFocus: false,
      },
      mutations: { retry: false },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (isServer) return makeQueryClient();
  // Reuse one client in the browser so a suspending render does not discard
  // the cache mid-flight.
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(getQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ActingAsProvider>
          <TriggerModalProvider>{children}</TriggerModalProvider>
        </ActingAsProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
