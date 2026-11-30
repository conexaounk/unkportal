import { createFileRoute } from "@tanstack/react-router";
import { artistsQuery } from "@/features/artists/hooks/useArtists";
import { ArtistShell } from "@/features/artists/sections/ArtistShell";

export const Route = createFileRoute("/admin/artistas/$intakeId")({
  head: () => ({ meta: [{"title": "UNK Portal — Perfil do artista"}, {"name": "description", "content": "Perfil e acompanhamento da jornada do artista na UNK Music."}, {"property": "og:title", "content": "UNK Portal — Perfil do artista"}, {"property": "og:description", "content": "Perfil e acompanhamento da jornada do artista na UNK Music."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }),
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(artistsQuery),
  pendingComponent: () => <p className="p-6 text-muted-foreground">Carregando artista...</p>,
  errorComponent: ({ error }) => <p role="alert" className="p-6 text-foreground">{error instanceof Error ? error.message : "Não foi possível carregar."}</p>,
  notFoundComponent: () => <p className="p-6 text-foreground">Artista não encontrado.</p>,
  component: function Shell() { const { intakeId } = Route.useParams(); return <ArtistShell intakeId={intakeId} />; },
});
