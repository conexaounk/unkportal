import { createFileRoute } from "@tanstack/react-router";
import { SummarySection } from "@/features/artists/sections/SummarySection";

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/")({
  head: () => ({
    meta: [
      { title: "UNK Portal — Resumo do artista" },
      {
        name: "description",
        content: "Visão geral do projeto, próximas etapas e situação comercial.",
      },
      { property: "og:title", content: "UNK Portal — Resumo do artista" },
      {
        property: "og:description",
        content: "Visão geral do projeto, próximas etapas e situação comercial.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: function Summary() {
    const { intakeId } = Route.useParams();
    return <SummarySection intakeId={intakeId} />;
  },
});
