import { SeverityNumber } from "@opentelemetry/api-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();

export const loggerProvider =
  token && host
    ? new LoggerProvider({
        resource: resourceFromAttributes({
          "service.name": "soham-kundu-portfolio",
        }),
        processors: [
          new BatchLogRecordProcessor({
            exporter: new OTLPLogExporter({
              url: `${host}/i/v1/logs`,
              headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
              },
            }),
          }),
        ],
      })
    : null;

export const posthogLogger = loggerProvider?.getLogger("posthog-portfolio-runtime");
let hasWarnedMissingConfiguration = false;

export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  if (!posthogLogger) {
    if (!hasWarnedMissingConfiguration && process.env.NODE_ENV !== "production") {
      hasWarnedMissingConfiguration = true;
      const missingVariable = token
        ? "NEXT_PUBLIC_POSTHOG_HOST"
        : "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN";

      console.warn(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
    return;
  }

  posthogLogger.emit({
    body: "Portfolio server instrumentation initialized",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      runtime: "nodejs",
    },
  });
}
