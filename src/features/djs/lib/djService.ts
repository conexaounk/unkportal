import { artistWorkerRequest } from "@/features/artists/lib/workerApi";

export interface DJ {
  id: string;
  full_name: string;
  artist_name?: string | null;
  email: string;
  avatar_url?: string | null;
  background_image_url?: string | null;
  instagram_url?: string | null;
  youtube_url?: string | null;
  tiktok_url?: string | null;
  soundcloud_url?: string | null;
  created_at: string;
}

type WorkerDJ = Record<string, unknown>;
type Collection = { data: WorkerDJ[] };

function mapDJ(row: WorkerDJ): DJ {
  return {
    id: String(row.id),
    full_name: String(row.full_name ?? row.nome_completo ?? row.artist_name ?? row.email ?? "DJ"),
    artist_name: (row.artist_name ?? row.nome_artista ?? null) as string | null,
    email: String(row.email ?? ""),
    avatar_url: (row.avatar_url ?? row.url_avatar ?? null) as string | null,
    background_image_url: (row.background_image_url ?? row.background_url ?? null) as string | null,
    instagram_url: (row.instagram_url ?? row.url_instagram ?? null) as string | null,
    youtube_url: (row.youtube_url ?? row.url_youtube ?? null) as string | null,
    tiktok_url: (row.tiktok_url ?? row.url_tiktok ?? null) as string | null,
    soundcloud_url: (row.soundcloud_url ?? row.url_soundcloud ?? null) as string | null,
    created_at: String(row.created_at ?? row.criado_em ?? new Date().toISOString()),
  };
}

export const djService = {
  async getAllDJs(): Promise<DJ[]> {
    const result = await artistWorkerRequest<Collection>(
      "/api/app/djs?limit=500&order=artist_name&direction=asc",
    );
    return result.data.map(mapDJ);
  },

  async getDJById(id: string): Promise<DJ | null> {
    try {
      const result = await artistWorkerRequest<WorkerDJ>(`/api/app/djs/${encodeURIComponent(id)}`);
      return mapDJ(result);
    } catch (error) {
      if (error instanceof Error && /não encontrado|not found/i.test(error.message)) return null;
      throw error;
    }
  },
};
