import { artistWorkerRequest } from "@/features/artists/lib/workerApi";

export const PRESSKIT_ORIGIN = "https://portal.sejaunk.app";

export function getArtistSlug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildPresskitUrl(identifier: string) {
  return `${PRESSKIT_ORIGIN}?shared=${encodeURIComponent(identifier)}`;
}

export async function presskitRpc<T>(
  name: "create_presskit_link" | "get_presskit_status" | "unlock_presskit",
  args: Record<string, unknown>,
): Promise<T> {
  if (name === "create_presskit_link") {
    return artistWorkerRequest<T>("/api/app/shared-media-links", {
      method: "POST",
      body: JSON.stringify({
        dj_id: args.dj_id ?? args.p_dj_id,
        duration_days: args.duration_days ?? 7,
      }),
    });
  }
  const token = String(args.identifier ?? args.p_identifier ?? args.token ?? "");
  if (!token) throw new Error("Informe o identificador do presskit.");
  return artistWorkerRequest<T>(`/api/app/public/presskit?token=${encodeURIComponent(token)}`);
}
