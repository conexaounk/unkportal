import { supabase } from "@/integrations/supabase/client";
import { env } from "@/lib/env";

export class ArtistWorkerError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ArtistWorkerError";
  }
}

export async function artistWorkerHeaders(): Promise<Headers> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error("Não foi possível validar sua sessão.");
  const headers = new Headers();
  if (data.session?.access_token) {
    headers.set("authorization", `Bearer ${data.session.access_token}`);
  }
  return headers;
}

export function artistWorkerAssetUrl(path: string, baseUrl = env.unkApiUrl): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${baseUrl}${normalizedPath}`;
}

export async function artistWorkerRequest<T>(
  path: string,
  init: RequestInit = {},
  baseUrl = env.unkApiUrl,
): Promise<T> {
  const headers = await artistWorkerHeaders();
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = artistWorkerAssetUrl(normalizedPath, baseUrl);
  const response = await fetch(url, { ...init, cache: init.cache ?? "no-store", headers });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new ArtistWorkerError("A solicitação não foi concluída.", response.status);
    }
    throw new ArtistWorkerError(
      `O endpoint ${path} não retornou JSON. Verifique se o Worker em ${baseUrl} está ativo e configurado.`,
      response.status,
    );
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "A solicitação não foi concluída.";
    throw new ArtistWorkerError(message, response.status);
  }
  if (payload === null) {
    throw new ArtistWorkerError(`O endpoint ${path} retornou uma resposta vazia.`, response.status);
  }
  return payload as T;
}

export async function artistWorkerBlobRequest(
  path: string,
  init: RequestInit = {},
  baseUrl = env.unkApiUrl,
): Promise<Blob> {
  const headers = await artistWorkerHeaders();
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = artistWorkerAssetUrl(normalizedPath, baseUrl);
  const response = await fetch(url, { ...init, cache: init.cache ?? "no-store", headers });
  if (!response.ok) {
    let message = "Não foi possível abrir o arquivo.";
    try {
      const payload = (await response.json()) as { error?: unknown };
      if (typeof payload.error === "string") message = payload.error;
    } catch {
      // Mantém a mensagem genérica quando o Worker responde sem JSON.
    }
    throw new ArtistWorkerError(message, response.status);
  }
  return response.blob();
}
