import { createFileRoute } from "@tanstack/react-router";
import ProtectedWorkspace from "@/components/WorkspaceHome";

// Like the original app, any other address (e.g. /dashboard) opens the workspace.
export const Route = createFileRoute("/$")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "UNK Portal — Dashboard" },
      { name: "description", content: "Gestão de artistas, DJs, agenda e projetos da UNK Music." },
      { property: "og:title", content: "UNK Portal — Dashboard" },
      { property: "og:description", content: "Gestão de artistas, DJs, agenda e projetos da UNK Music." },
    ],
  }),
  component: ProtectedWorkspace,
});
