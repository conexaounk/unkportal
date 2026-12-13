import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useAuth } from "@/features/auth/auth";
import { ArtistPortal } from "@/features/artists/sections/ArtistPortal";

export const Route = createFileRoute("/portal/artista")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Meu espaço de artista — UNK Portal" },
      {
        name: "description",
        content: "Acompanhe seu contrato, materiais e evolução na UNK Music.",
      },
    ],
  }),
  component: ArtistPortalRoute,
});

function ArtistPortalRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading)
    return (
      <main className="min-h-screen bg-background p-8 text-foreground">Carregando sessão…</main>
    );
  if (!user) return <Navigate to="/login" replace />;
  return <ArtistPortal />;
}
