import type { Instrumentation } from "next";

export function register() {}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const captured = error instanceof Error ? error : new Error(String(error));
  const digest = typeof error === "object" && error && "digest" in error ? String(error.digest) : undefined;
  console.error(JSON.stringify({
    event: "request_error",
    timestamp: new Date().toISOString(),
    error: {
      name: captured.name,
      message: captured.message,
      digest
    },
    request: {
      method: request.method,
      path: request.path
    },
    context: {
      routePath: context.routePath,
      routeType: context.routeType,
      routerKind: context.routerKind
    }
  }));
};
