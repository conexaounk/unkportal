import { createFileRoute } from "@tanstack/react-router";
import { WorkspaceSectionPlaceholder } from "@/components/WorkspaceSectionPlaceholder";

export const Route = createFileRoute("/_authenticated/financeiro")({
  ssr: false,
  component: function FinanceRoute() {
    return <WorkspaceSectionPlaceholder title="Financeiro" />;
  },
});
