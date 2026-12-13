import { createFileRoute } from "@tanstack/react-router";
import ProducersPage from "@/features/producers/ProducersPage";

export const Route = createFileRoute("/_authenticated/produtores")({
  ssr: false,
  component: ProducersPage,
});
