import { supabase } from "@/integrations/supabase/client";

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

const WORKER_BASE_URL = (
  import.meta.env.VITE_UNK_API_URL?.trim() || "https://api.sejaunk.app"
).replace(/\/+$/, "");

export function artistWorkerAssetUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return WORKER_BASE_URL ? `${WORKER_BASE_URL}${normalizedPath}` : normalizedPath;
}

export async function artistWorkerRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = await artistWorkerHeaders();
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = artistWorkerAssetUrl(normalizedPath);
  const response = await fetch(url, { ...init, headers });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    if (!response.ok) {
      throw new ArtistWorkerError("A solicitação não foi concluída.", response.status);
    }
    throw new ArtistWorkerError(
      `O endpoint ${path} não retornou JSON. Verifique se o Worker em ${WORKER_BASE_URL} está ativo e configurado.`,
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

export async function artistWorkerBlobRequest(path: string, init: RequestInit = {}): Promise<Blob> {
  const headers = await artistWorkerHeaders();
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = artistWorkerAssetUrl(normalizedPath);
  const response = await fetch(url, { ...init, headers });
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
