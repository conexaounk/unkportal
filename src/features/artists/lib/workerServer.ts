import { getRequest } from "@tanstack/react-start/server";

export async function artistWorkerServerRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const authorization = getRequest()?.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    throw new Error("Sessão não autorizada para acessar o Worker.");
  const baseUrl = (
    process.env["UNK_API_URL"] ||
    process.env["VITE_UNK_API_URL"] ||
    "https://api.sejaunk.app"
  ).replace(/\/+$/, "");
  const headers = new Headers(init.headers);
  headers.set("authorization", authorization);
  if (init.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const urlPath = path.startsWith("/") ? path : `/${path}`;
  const response = await fetch(`${baseUrl}${urlPath}`, { ...init, headers });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error(
      response.ok ? "O Worker não retornou JSON." : "A solicitação ao Worker falhou.",
    );
  }
  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof payload.error === "string"
        ? payload.error
        : "A solicitação ao Worker falhou.";
    throw new Error(message);
  }
  return payload as T;
}
