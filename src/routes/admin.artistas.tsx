import { createFileRoute, Navigate, Outlet } from "@tanstack/react-router";
import { Suspense } from "react";
import WorkspaceLayout from "@/components/layout/WorkspaceLayout";
import { useAuth } from "@/contexts/auth";
import { useWorkspaceNavigation } from "@/lib/workspace-navigation";

export const Route = createFileRoute("/admin/artistas")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Artistas — UNK Portal" },
      { name: "description", content: "Jornada e gestão dos artistas da UNK Music." },
      { property: "og:title", content: "Artistas — UNK Portal" },
      { property: "og:description", content: "Jornada e gestão dos artistas da UNK Music." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArtistsLayout,
});

function ArtistsLayout() {
  const { user, isLoading } = useAuth();
  const { navigateToPage } = useWorkspaceNavigation();

  if (isLoading)
    return (
      <main className="min-h-screen bg-background p-8 text-foreground">Carregando sessão...</main>
    );
  if (!user) return <Navigate to="/login" replace />;
  return (
    <WorkspaceLayout activeNav="Artistas" onNavigate={navigateToPage}>
      <Suspense
        fallback={<p className="p-6 text-muted-foreground">Carregando área de artistas…</p>}
      >
        <Outlet />
      </Suspense>
    </WorkspaceLayout>
  );
}
