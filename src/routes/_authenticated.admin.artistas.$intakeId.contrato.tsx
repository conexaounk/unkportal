import { createFileRoute } from "@tanstack/react-router";
import { ContractSection } from "@/features/artists/sections/ContractSection";

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/contrato")({
  head: () => ({
    meta: [
      { title: "UNK Portal — Contrato e acesso do artista" },
      { name: "description", content: "Contratação e liberação dos módulos do artista." },
      { property: "og:title", content: "UNK Portal — Contrato e acesso do artista" },
      { property: "og:description", content: "Contratação e liberação dos módulos do artista." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContractRoute,
});

function ContractRoute() {
  const { intakeId } = Route.useParams();
  return <ContractSection intakeId={intakeId} />;
}
