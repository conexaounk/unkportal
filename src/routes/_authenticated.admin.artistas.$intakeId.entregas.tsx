import { createFileRoute } from "@tanstack/react-router";
import { ArtistDeliveriesSection } from "@/features/artists/sections/ArtistDeliveriesSection";

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/entregas")({
  ssr: false,
  head: () => ({ meta: [{ title: "UNK Portal — Entregas do artista" }] }),
  component: function Page() {
    const { intakeId } = Route.useParams();
    return <ArtistDeliveriesSection intakeId={intakeId} />;
  },
});
