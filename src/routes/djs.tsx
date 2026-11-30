import { createFileRoute, Outlet } from "@tanstack/react-router";
import { WorkspacePage } from "@/components/WorkspaceHome";

export const Route = createFileRoute("/djs")({
  ssr: false,
  component: function DJsLayoutRoute() {
    return (
      <WorkspacePage activeNav="DJs">
        <Outlet />
      </WorkspacePage>
    );
  },
});
