import { createFileRoute } from "@tanstack/react-router";
import AgendaPage from "@/features/agenda/AgendaPage";

export const Route = createFileRoute("/_authenticated/agenda")({
  ssr: false,
  component: AgendaPage,
});
