import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/WorkspaceHome";
import ProducersPage from "@/views/ProducersPage";

export const Route = createFileRoute("/produtores")({
  ssr: false,
  component: function ProducersRoute() {
    return (
      <WorkspacePage activeNav="Produtores">
        <ProducersPage />
      </WorkspacePage>
    );
  },
});
