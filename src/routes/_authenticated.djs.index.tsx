import { createFileRoute } from "@tanstack/react-router";
import DJManagementPage from "@/features/djs/DJManagementPage";

export const Route = createFileRoute("/_authenticated/djs/")({
  ssr: false,
  component: function DJsIndexRoute() {
    return <DJManagementPage />;
  },
});
