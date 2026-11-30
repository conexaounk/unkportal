import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceDashboard, WorkspacePage } from "@/components/WorkspaceHome";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://sejaunk.app/" },
      { property: "og:image", content: "https://sejaunk.app/icon-512.png" },
      { property: "og:image:width", content: "512" },
      { property: "og:image:height", content: "512" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:image", content: "https://sejaunk.app/icon-512.png" },
      { title: "UNK Portal — Espaço de trabalho" },
      { name: "description", content: "Gestão de artistas, DJs, agenda e projetos da UNK Music." },
      { property: "og:title", content: "UNK Portal — Espaço de trabalho" },
      {
        property: "og:description",
        content: "Gestão de artistas, DJs, agenda e projetos da UNK Music.",
      },
    ],
    links: [{ rel: "canonical", href: "https://sejaunk.app/" }],
  }),
  component: function DashboardRoute() {
    return (
      <WorkspacePage activeNav="Visão geral">
        <WorkspaceDashboard />
      </WorkspacePage>
    );
  },
});
