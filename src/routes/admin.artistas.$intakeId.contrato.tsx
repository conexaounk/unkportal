import { createFileRoute } from "@tanstack/react-router";
import { ComingSoon } from "@/features/artists/components/Section";

export const Route = createFileRoute("/admin/artistas/$intakeId/contrato")({
  head: () => ({ meta: [{"title": "UNK Portal — Contrato e acesso do artista"}, {"name": "description", "content": "Contratação e liberação dos módulos do artista."}, {"property": "og:title", "content": "UNK Portal — Contrato e acesso do artista"}, {"property": "og:description", "content": "Contratação e liberação dos módulos do artista."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }),
  component: () => <ComingSoon title="Contrato & acesso" stage={6} />,
});
