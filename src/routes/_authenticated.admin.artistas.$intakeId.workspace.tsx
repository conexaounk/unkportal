import { createFileRoute } from "@tanstack/react-router";
import { ArtistWorkspaceSection } from "@/features/artists/sections/ArtistWorkspaceSection";

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/workspace")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "UNK Portal — Espaço do artista" },
      {
        name: "description",
        content: "Tarefas, materiais, conteúdo, marcos e decisões do artista.",
      },
      { property: "og:title", content: "UNK Portal — Espaço do artista" },
      { property: "og:description", content: "Gestão do trabalho artístico pela equipe UNK." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: function Page() {
    const { intakeId } = Route.useParams();
    return <ArtistWorkspaceSection intakeId={intakeId} />;
  },
});
