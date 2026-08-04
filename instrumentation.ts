import { trace } from "@opentelemetry/api";
import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation.node");
  }
}

export const onRequestError: Instrumentation.onRequestError = async (
  err,
  request,
  context,
) => {
  const span = trace.getActiveSpan();
  if (span) {
    span.recordException(err instanceof Error ? err : new Error(String(err)));
    span.setAttribute("next.route_type", context.routeType);
    span.setAttribute("next.router_kind", context.routerKind);
  }
};
