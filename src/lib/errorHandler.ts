/**
 * Extract a human-readable error message from various error types
 * Handles Error objects, Supabase errors, and generic objects
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

export function extractErrorMessage(
  error: unknown,
  defaultMessage: string = "Erro desconhecido",
): string {
  // Handle Error instances
  if (error instanceof Error) {
    return error.message || defaultMessage;
  }

  // Handle objects with various error message properties
  if (isRecord(error)) {
    const err = error;

    // Try common error message properties in order of preference
    if (typeof err.message === "string" && err.message && err.message !== "[object Object]") {
      return err.message;
    }
    if (typeof err.error_description === "string" && err.error_description) {
      return err.error_description;
    }
    if (typeof err.msg === "string" && err.msg) {
      return err.msg;
    }
    if (typeof err.details === "string" && err.details && err.details !== "[object Object]") {
      return err.details;
    }
    if (typeof err.hint === "string" && err.hint && err.hint !== "[object Object]") {
      return err.hint;
    }

    // Try to extract error message from nested properties (Supabase format)
    if (isRecord(err.error)) {
      const nestedError = err.error;
      if (typeof nestedError.message === "string" && nestedError.message) {
        return nestedError.message;
      }
    }

    // Handle Supabase constraint violations
    const code = typeof err.code === "string" ? err.code : undefined;
    const hint = typeof err.hint === "string" ? err.hint : "";
    if (code) {
      if (code === "23505") {
        return "Campo duplicado - este valor já existe no banco de dados";
      }
      if (code === "23503") {
        const tableName = hint.includes("contracts")
          ? "contrato"
          : hint.includes("profiles")
            ? "perfil"
            : hint.includes("admin_events")
              ? "evento"
              : "dados relacionados";
        return `Referência inválida - verifique se o ${tableName} existe e está corretamente vinculado.`;
      }
      if (code === "23502") {
        return "Um campo obrigatório não foi preenchido - verifique se todos os dados necessários foram fornecidos.";
      }
      if (code === "42P01") {
        return "Tabela não encontrada no banco de dados";
      }
      if (code === "42703") {
        return "Campo não encontrado no banco de dados - há um problema com a estrutura dos dados.";
      }
    }

    // Last resort: check for error code and message combination
    if (code && typeof err.message === "string" && err.message) {
      return `Erro (${code}): ${err.message}`;
    }

    // Try to get response body if available (from failed fetch)
    if (err.body) {
      try {
        if (typeof err.body === "string") {
          return err.body;
        }
      } catch {
        // Ignore conversion errors
      }
    }

    // Last resort: convert to string
    try {
      const stringified = String(err);
      if (stringified && stringified !== "[object Object]") {
        return stringified;
      }
    } catch {
      // Ignore conversion errors
    }

    // If we still don't have a message, provide default
    return defaultMessage;
  }

  // Handle string errors
  if (typeof error === "string") {
    return error || defaultMessage;
  }

  return defaultMessage;
}
