import { createFileRoute } from "@tanstack/react-router";
import DJManagementPage from "@/views/DJManagementPage";

export const Route = createFileRoute("/_authenticated/djs/")({
  ssr: false,
  component: function DJsIndexRoute() {
    return <DJManagementPage />;
  },
});
