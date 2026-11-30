import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/WorkspaceHome";
import ProjectsPage from "@/views/ProjectsPage";

export const Route = createFileRoute("/projetos")({
  ssr: false,
  component: function ProjectsRoute() {
    return (
      <WorkspacePage activeNav="Projetos">
        <ProjectsPage />
      </WorkspacePage>
    );
  },
});
