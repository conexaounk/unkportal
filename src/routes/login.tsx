import { createFileRoute } from "@tanstack/react-router";
import Login from "@/features/auth/Login";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Entrar — UNK Portal" },
      { name: "description", content: "Acesse o portal da UNK Music." },
      { property: "og:title", content: "Entrar — UNK Portal" },
      { property: "og:description", content: "Acesse o portal da UNK Music." },
    ],
  }),
  component: Login,
});
