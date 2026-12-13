export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  console.error("[erro-da-aplicacao]", error, context);
}
