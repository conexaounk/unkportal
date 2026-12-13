import { artistWorkerRequest } from "../../artists/lib/workerApi";

export type AppResourceCollection<T> = {
  data: T[];
  limit: number;
  offset: number;
};

export function isWorkerAppEnabled(resource: string): boolean {
  const configured = import.meta.env.VITE_UNK_WORKER_RESOURCES;
  if (typeof configured === "string") {
    return configured
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .includes(resource);
  }
  return false;
}

export function appWorkerResource(
  resource: "projects" | "agenda" | "settings" | "contracts" | "media",
): "user-projects" | "agenda-items" | "company-settings" | "contracts" | "dj-media" {
  if (resource === "projects") return "user-projects";
  if (resource === "agenda") return "agenda-items";
  if (resource === "settings") return "company-settings";
  if (resource === "contracts") return "contracts";
  return "dj-media";
}

export async function listAppResources<T>(
  resource: string,
  params: Record<string, string | number> = {},
): Promise<AppResourceCollection<T>> {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) searchParams.set(key, String(value));
  const query = searchParams.toString();
  return artistWorkerRequest<AppResourceCollection<T>>(
    `/api/app/${encodeURIComponent(resource)}${query ? `?${query}` : ""}`,
  );
}

export async function getAppResource<T>(resource: string, id: string): Promise<T> {
  return artistWorkerRequest<T>(
    `/api/app/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
  );
}

export async function createAppResource<T>(
  resource: string,
  body: Record<string, unknown>,
): Promise<T> {
  return artistWorkerRequest<T>(`/api/app/${encodeURIComponent(resource)}`, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateAppResource<T>(
  resource: string,
  id: string,
  body: Record<string, unknown>,
): Promise<T> {
  return artistWorkerRequest<T>(
    `/api/app/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    },
  );
}

export async function deleteAppResource(
  resource: string,
  id: string,
): Promise<{ deleted: boolean; id: string }> {
  return artistWorkerRequest<{ deleted: boolean; id: string }>(
    `/api/app/${encodeURIComponent(resource)}/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}
