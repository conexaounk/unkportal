import { queryOptions } from "@tanstack/react-query";
import { artistWorkerBlobRequest, artistWorkerRequest } from "../lib/workerApi";
import type { Dossier, PortalModule } from "../lib/artist-program";

export type ArtistPortalData = {
  profile: {
    intake_id: string;
    artist_name: string;
    genre: string;
    avatar_url: string | null;
    bio: string | null;
    instagram_url: string | null;
    tiktok_url: string | null;
    youtube_url: string | null;
    portfolio_url: string | null;
  };
  contract: {
    id: string;
    status: string;
    kind: string | null;
    starts_on: string;
    ends_on: string | null;
    modules: PortalModule[];
    total: number;
    paid_amount: number;
  };
  dossier: Dossier | null;
  dossier_published_at: string | null;
  posts: {
    id: string;
    titulo: string;
    descricao: string | null;
    canal: string | null;
    situacao: string | null;
    agendado_para: string | null;
    legenda: string | null;
    roteiro: string | null;
    marcadores: string | null;
    url_midia: string | null;
    link: string | null;
    feedback_artista: string | null;
    aprovado_em: string | null;
    criado_em: string | null;
  }[];
  files: {
    id: string;
    nome: string;
    pasta: string | null;
    tipo: string | null;
    tamanho: number | null;
    criado_em: string | null;
  }[];
  milestones: {
    id: string;
    titulo: string;
    fase: number;
    concluido: number | boolean;
    concluido_em: string | null;
  }[];
  agenda: {
    id: string;
    titulo: string;
    descricao: string | null;
    data: string | null;
    categoria: string | null;
    situacao: string | null;
  }[];
};

export const artistPortalQuery = (userId: string) =>
  queryOptions({
    queryKey: ["artist-portal", userId],
    queryFn: () => artistWorkerRequest<ArtistPortalData>("/api/artist-portal"),
    retry: false,
    enabled: Boolean(userId),
  });

export async function downloadArtistPortalFile(fileId: string, name: string) {
  const blob = await artistWorkerBlobRequest(
    `/api/artist-portal/files/${encodeURIComponent(fileId)}`,
  );
  const href = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = name;
    anchor.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
  }
}
