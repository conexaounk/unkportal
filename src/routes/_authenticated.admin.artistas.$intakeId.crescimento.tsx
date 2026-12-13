import { createFileRoute } from "@tanstack/react-router";
import { ArtistGrowthSection } from "@/features/artists/sections/ArtistGrowthSection";

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/crescimento")({
  ssr: false,
  head: () => ({ meta: [{ title: "UNK Portal — Crescimento do artista" }] }),
  component: function Page() {
    const { intakeId } = Route.useParams();
    return <ArtistGrowthSection intakeId={intakeId} />;
  },
});
