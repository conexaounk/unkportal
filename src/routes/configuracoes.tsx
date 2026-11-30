import { createFileRoute } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/WorkspaceHome";
import SettingsPage from "@/views/SettingsPage";

export const Route = createFileRoute("/configuracoes")({
  ssr: false,
  component: function SettingsRoute() {
    return (
      <WorkspacePage activeNav="Configurações">
        <SettingsPage />
      </WorkspacePage>
    );
  },
});
