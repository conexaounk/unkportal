import { createFileRoute } from "@tanstack/react-router";
import { artistsQuery } from "@/features/artists/hooks/useArtists";
import { ArtistsBoard } from "@/features/artists/sections/ArtistsBoard";

export const Route = createFileRoute("/admin/artistas/")({
  head: () => ({ meta: [{"title": "UNK Portal — Jornada dos artistas"}, {"name": "description", "content": "Lista e acompanhamento dos projetos artísticos da equipe UNK."}, {"property": "og:title", "content": "UNK Portal — Jornada dos artistas"}, {"property": "og:description", "content": "Lista e acompanhamento dos projetos artísticos da equipe UNK."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }),
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(artistsQuery),
  pendingComponent: () => <p className="p-6 text-muted-foreground">Carregando artistas...</p>,
  errorComponent: ({ error }) => <p role="alert" className="p-6 text-foreground">{error instanceof Error ? error.message : "Não foi possível carregar."}</p>,
  component: ArtistsBoard,
});
