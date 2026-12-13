import {
  artistWorkerAssetUrl,
  artistWorkerBlobRequest,
  artistWorkerRequest,
} from "../features/artists/lib/workerApi";
import type { DjEvent, DjMedia, DjRecord } from "../types/dj";

type WorkerCollection<T> = { data: T[]; limit: number; offset: number };
type RawDj = Record<string, unknown>;

function bool(value: unknown): boolean | null {
  return value == null ? null : Boolean(value);
}

function mapDj(row: RawDj): DjRecord {
  return {
    id: String(row.id),
    artist_name: (row.artist_name ?? row.nome_artista ?? null) as string | null,
    full_name: String(row.full_name ?? row.nome_completo ?? ""),
    genre: (row.genre ?? row.genero ?? null) as string | null,
    email: String(row.email ?? ""),
    whatsapp: (row.whatsapp ?? null) as number | string | null,
    location: (row.location ?? row.localizacao ?? null) as string | null,
    birth_date: (row.birth_date ?? row.data_nascimento ?? null) as string | null,
    cpf: (row.cpf ?? null) as string | null,
    pix_key: (row.pix_key ?? row.chave_pix ?? null) as string | null,
    portfolio_url: (row.portfolio_url ?? row.url_portfolio ?? null) as string | null,
    instagram_url: (row.instagram_url ?? row.url_instagram ?? null) as string | null,
    youtube_url: (row.youtube_url ?? row.url_youtube ?? null) as string | null,
    tiktok_url: (row.tiktok_url ?? row.url_tiktok ?? null) as string | null,
    soundcloud_url: (row.soundcloud_url ?? row.url_soundcloud ?? null) as string | null,
    branding_url: (row.branding_url ??
      row.visual_identity_url ??
      row.url_identidade_visual ??
      null) as string | null,
    base_price: (row.base_price ?? row.preco_base ?? null) as number | null,
    avatar_url: (row.avatar_url ?? row.url_avatar ?? null) as string | null,
    background_image_url: (row.background_image_url ??
      row.background_url ??
      row.url_imagem_fundo ??
      null) as string | null,
    is_active: bool(row.is_active ?? row.active ?? row.esta_ativo),
    unkash_enabled: bool(row.unkash_enabled ?? row.unkash_active ?? row.unkash_ativo),
    created_at: (row.created_at ?? row.criado_em ?? null) as string | null,
  };
}

function mapMedia(row: Record<string, unknown>): DjMedia {
  return {
    id: String(row.id),
    dj_id: String(row.dj_id),
    file_name: String(row.file_name ?? "arquivo"),
    file_url: String(row.file_url ?? ""),
    file_type: String(row.file_type ?? "document"),
    category: String(row.category ?? "other"),
    file_size: (row.file_size ?? null) as number | null,
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    description: (row.description ?? null) as string | null,
  };
}

function mapEvent(row: Record<string, unknown>): DjEvent {
  return {
    id: String(row.id),
    event_name: String(row.event_name ?? row.title ?? "Evento"),
    event_date: String(row.event_date ?? row.date ?? ""),
    location: (row.location ?? row.place ?? null) as string | null,
    cache_value: (row.cache_value ?? null) as number | null,
    status: (row.status ?? null) as string | null,
  };
}

export async function listDjs(): Promise<DjRecord[]> {
  const result = await artistWorkerRequest<{ data: RawDj[] }>("/api/djs?limit=500&offset=0");
  return (result.data ?? []).map(mapDj);
}

export async function saveDj(
  id: string | null,
  payload: Record<string, unknown>,
): Promise<DjRecord> {
  const result = await artistWorkerRequest<RawDj>(
    id ? `/api/app/djs/${encodeURIComponent(id)}` : "/api/app/djs",
    {
      method: id ? "PATCH" : "POST",
      body: JSON.stringify(payload),
    },
  );
  return mapDj(result);
}

export async function loadDjDetails(
  djId: string,
): Promise<{ events: DjEvent[]; media: DjMedia[] }> {
  const [direct, associations, media] = await Promise.all([
    artistWorkerRequest<WorkerCollection<Record<string, unknown>>>(
      `/api/app/admin-events?dj_id=${encodeURIComponent(djId)}&order=event_date&direction=asc&limit=500`,
    ),
    artistWorkerRequest<WorkerCollection<Record<string, unknown>>>(
      `/api/app/event-djs?dj_id=${encodeURIComponent(djId)}&limit=500`,
    ),
    artistWorkerRequest<WorkerCollection<Record<string, unknown>>>(
      `/api/app/dj-media?dj_id=${encodeURIComponent(djId)}&order=created_at&direction=desc&limit=500`,
    ),
  ]);
  const directEvents = (direct.data ?? []).map(mapEvent);
  const directIds = new Set(directEvents.map((item) => item.id));
  const linkedIds = (associations.data ?? [])
    .map((item) => String(item.event_id))
    .filter((id) => !directIds.has(id));
  const linked = await Promise.all(
    linkedIds.map((id) =>
      artistWorkerRequest<Record<string, unknown>>(
        `/api/app/admin-events/${encodeURIComponent(id)}`,
      ).then(mapEvent),
    ),
  );
  const byEvent = new Map((associations.data ?? []).map((item) => [String(item.event_id), item]));
  const events = [...directEvents, ...linked]
    .map((event) => {
      const association = byEvent.get(event.id);
      return {
        ...event,
        cache_value:
          event.cache_value ??
          ((association?.cache_value ?? association?.fee ?? null) as number | null),
      };
    })
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  return { events, media: (media.data ?? []).map(mapMedia) };
}

export async function createEvent(payload: Record<string, unknown>): Promise<DjEvent> {
  const result = await artistWorkerRequest<Record<string, unknown>>("/api/app/admin-events", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapEvent(result);
}

export async function uploadDjFile(djId: string, file: File, prefix = "media"): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const key = `dj-media/${djId}/${prefix}/${crypto.randomUUID()}-${safeName}`;
  const form = new FormData();
  form.set("key", key);
  form.set("file", file, file.name);
  await artistWorkerRequest("/api/app/files/dj-presskit", { method: "POST", body: form });
  return key;
}

export async function uploadDjProfileImage(
  djId: string,
  file: File,
  type: "avatar" | "background",
): Promise<string> {
  const key = `avatar-djs/${djId}/${type}/${crypto.randomUUID()}.jpg`;
  const form = new FormData();
  form.set("key", key);
  form.set("file", file, file.name);
  const uploaded = await artistWorkerRequest<{ key: string }>("/api/app/files/dj-presskit", {
    method: "POST",
    body: form,
  });
  if (uploaded.key !== key) {
    throw new Error("O Worker retornou uma chave de imagem diferente da enviada.");
  }
  return artistWorkerAssetUrl(`/api/app/public/dj-profile?key=${encodeURIComponent(uploaded.key)}`);
}

export async function createMedia(payload: Record<string, unknown>): Promise<DjMedia> {
  const result = await artistWorkerRequest<Record<string, unknown>>("/api/app/dj-media", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return mapMedia(result);
}

export async function getDjMediaPreviewUrl(djId: string, fileKey: string): Promise<string> {
  if (
    fileKey.startsWith("blob:") ||
    fileKey.startsWith("http://") ||
    fileKey.startsWith("https://")
  ) {
    return fileKey;
  }
  const blob = await artistWorkerBlobRequest(
    `/api/app/dj-media/file?dj_id=${encodeURIComponent(djId)}&key=${encodeURIComponent(fileKey)}`,
  );
  return URL.createObjectURL(blob);
}

export async function deleteMedia(mediaId: string): Promise<boolean> {
  await artistWorkerRequest(`/api/app/dj-media/${encodeURIComponent(mediaId)}`, {
    method: "DELETE",
  });
  return true;
}

export async function createShareLink(
  djId: string,
): Promise<{ share_token: string; expires_at: string }> {
  return artistWorkerRequest("/api/app/shared-media-links", {
    method: "POST",
    body: JSON.stringify({ dj_id: djId, duration_days: 7 }),
  });
}

export type PublicPresskit = { dj: DjRecord; media: DjMedia[] };
export async function loadPublicPresskit(token: string): Promise<PublicPresskit> {
  const result = await artistWorkerRequest<{ dj: RawDj; media: Record<string, unknown>[] }>(
    `/api/app/public/presskit?token=${encodeURIComponent(token)}`,
  );
  return { dj: mapDj(result.dj), media: (result.media ?? []).map(mapMedia) };
}
