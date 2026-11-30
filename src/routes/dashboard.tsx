import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  validateSearch: z.object({ nav: z.string().optional() }),
  beforeLoad: ({ search }) => {
    switch (search.nav) {
      case "Agenda":
        throw redirect({ to: "/agenda" });
      case "DJs":
        throw redirect({ to: "/djs" });
      case "Artistas":
        throw redirect({ to: "/admin/artistas" });
      case "Produtores":
        throw redirect({ to: "/produtores" });
      case "Projetos":
        throw redirect({ to: "/projetos" });
      case "Financeiro":
        throw redirect({ to: "/financeiro" });
      case "Marketing":
        throw redirect({ to: "/marketing" });
      case "Configurações":
        throw redirect({ to: "/configuracoes" });
      default:
        throw redirect({ to: "/" });
    }
  },
});
