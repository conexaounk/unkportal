import { createFileRoute } from "@tanstack/react-router";
import { ManagedIntakePage } from "@/features/artists/sections/ManagedIntakePage";

export const Route = createFileRoute("/_authenticated/admin/artistas/novo")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "UNK Portal — Cadastrar artista" },
      {
        name: "description",
        content: "Cadastro assistido de artistas e respostas para seu espaço de trabalho.",
      },
      { property: "og:title", content: "UNK Portal — Cadastrar artista" },
      { property: "og:description", content: "Cadastro e direção artística pela equipe UNK." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ManagedIntakePage,
});
