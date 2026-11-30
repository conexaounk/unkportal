import { createFileRoute } from "@tanstack/react-router";
import ArtisticIntakePage from "@/features/artists/sections/DirectionInvite";

export const Route = createFileRoute("/direcao/convite/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Convite de direção artística — UNK Music" },
      { name: "description", content: "Questionário de direção artística da UNK Music." },
      { property: "og:title", content: "Convite de direção artística — UNK Music" },
      { property: "og:description", content: "Questionário de direção artística da UNK Music." },
    ],
  }),
  component: ArtisticIntakePage,
});
