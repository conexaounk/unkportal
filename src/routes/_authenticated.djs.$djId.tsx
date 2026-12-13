import { createFileRoute } from "@tanstack/react-router";
import DJManagementPage from "@/views/DJManagementPage";

export const Route = createFileRoute("/_authenticated/djs/$djId")({
  ssr: false,
  component: function DJDetailRoute() {
    const { djId } = Route.useParams();
    return <DJManagementPage key={djId} initialDjId={djId} />;
  },
});
