import { createFileRoute } from "@tanstack/react-router";
import { CreativeHub } from "@/features/artists/sections/CreativeHub";

export const Route = createFileRoute("/_authenticated/marketing")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "UNK Portal — Central de criação" },
      {
        name: "description",
        content: "Projetos criativos e conversas estratégicas com Hermes por artista.",
      },
    ],
  }),
  component: CreativeHub,
});
