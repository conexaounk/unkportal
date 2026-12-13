import { createFileRoute } from "@tanstack/react-router";
import ProjectsPage from "@/views/ProjectsPage";

export const Route = createFileRoute("/_authenticated/projetos")({
  ssr: false,
  component: ProjectsPage,
});
