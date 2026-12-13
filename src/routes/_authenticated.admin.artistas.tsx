import { createFileRoute, Outlet } from "@tanstack/react-router";
import { Suspense } from "react";

export const Route = createFileRoute("/_authenticated/admin/artistas")({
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
  return (
    <Suspense fallback={<p className="p-6 text-muted-foreground">Carregando área de artistas…</p>}>
      <Outlet />
    </Suspense>
  );
}
