import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceSectionPlaceholder } from "@/components/WorkspaceSectionPlaceholder";

export const Route = createFileRoute("/marketing")({
  ssr: false,
  component: function MarketingRoute() {
    return <WorkspaceSectionPlaceholder title="Marketing" />;
  },
});
