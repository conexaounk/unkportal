import { createFileRoute } from "@tanstack/react-router";
import AgendaPage from "@/views/AgendaPage";

export const Route = createFileRoute("/_authenticated/agenda")({
  ssr: false,
  component: AgendaPage,
});
