import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { answersQuery } from "@/features/artists/hooks/useAnswers";
import { useArtist } from "@/features/artists/hooks/useArtist";
import { ManagedIntakePage } from "@/features/artists/sections/ManagedIntakePage";

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/cadastro")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "UNK Portal — Editar cadastro do artista" },
      {
        name: "description",
        content: "Atualize as respostas fornecidas pelo gestor para o artista.",
      },
      { property: "og:title", content: "UNK Portal — Editar cadastro do artista" },
      { property: "og:description", content: "Respostas e dados do projeto artístico." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }) => (
    <p role="alert">
      {error instanceof Error ? error.message : "Não foi possível carregar o cadastro."}
    </p>
  ),
  component: function Page() {
    const { intakeId } = Route.useParams();
    const { data } = useSuspenseQuery(answersQuery(intakeId));
    const { artist } = useArtist(intakeId);
    return (
      <ManagedIntakePage
        key={intakeId}
        intakeId={intakeId}
        artistName={artist?.artist_name}
        genre={artist?.genre}
        initialAnswers={data.answers}
      />
    );
  },
});
