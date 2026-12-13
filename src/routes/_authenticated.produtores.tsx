import { createFileRoute } from "@tanstack/react-router";
import ProducersPage from "@/views/ProducersPage";

export const Route = createFileRoute("/_authenticated/produtores")({
  ssr: false,
  component: ProducersPage,
});
