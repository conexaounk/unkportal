import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/WorkspaceHome";
import AgendaPage from "@/views/AgendaPage";

export const Route = createFileRoute("/agenda")({
  ssr: false,
  component: function AgendaRoute() {
    return (
      <WorkspacePage activeNav="Agenda">
        <AgendaPage />
      </WorkspacePage>
    );
  },
});
