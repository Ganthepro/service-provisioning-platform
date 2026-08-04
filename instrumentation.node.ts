import { registerOTel } from "@vercel/otel";
import { BatchSpanProcessor } from "@opentelemetry/sdk-trace-base";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { PrometheusExporter } from "@opentelemetry/exporter-prometheus";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import {
  CompositePropagator,
  W3CTraceContextPropagator,
  W3CBaggagePropagator,
} from "@opentelemetry/core";
import { B3Propagator } from "@opentelemetry/propagator-b3";
import { SpanStatusCode } from "@opentelemetry/api";

const serviceName = process.env.SERVICE_NAME;
const otlpEndpoint =
  process.env.TELEMETRY_ENDPOINT ?? "http://localhost:4318/v1/traces";
const prometheusPort = Number(process.env.PROMETHEUS_PORT ?? 9000);

registerOTel({
  serviceName,
  contextManager: new AsyncLocalStorageContextManager(),
  spanProcessors: [
    new BatchSpanProcessor(new OTLPTraceExporter({ url: otlpEndpoint })),
  ],
  metricReaders: [new PrometheusExporter({ port: prometheusPort })],
  instrumentations: [
    ...getNodeAutoInstrumentations({
      "@opentelemetry/instrumentation-http": {
        responseHook: (span, response) => {
          const statusCode = (response as { statusCode?: number })
            ?.statusCode;
          if (statusCode && statusCode >= 400) {
            span.setStatus({
              code: SpanStatusCode.ERROR,
              message: `HTTP Status Code: ${statusCode}`,
            });
          }
        },
      },
    }),
  ],
  propagators: [
    new CompositePropagator({
      propagators: [
        new W3CTraceContextPropagator(),
        new W3CBaggagePropagator(),
        new B3Propagator(),
      ],
    }),
  ],
});
