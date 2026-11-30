import { useNavigate } from "@tanstack/react-router";

export function useWorkspaceNavigation() {
  const navigate = useNavigate();

  const navigateToPage = (page: string) => {
    switch (page) {
      case "Visão geral":
        void navigate({ to: "/" });
        break;
      case "Agenda":
        void navigate({ to: "/agenda" });
        break;
      case "DJs":
        void navigate({ to: "/djs" });
        break;
      case "Artistas":
        void navigate({ to: "/admin/artistas" });
        break;
      case "Produtores":
        void navigate({ to: "/produtores" });
        break;
      case "Projetos":
        void navigate({ to: "/projetos" });
        break;
      case "Financeiro":
        void navigate({ to: "/financeiro" });
        break;
      case "Marketing":
        void navigate({ to: "/marketing" });
        break;
      case "Configurações":
        void navigate({ to: "/configuracoes" });
        break;
    }
  };

  const openDj = (djId: string) => void navigate({ to: "/djs/$djId", params: { djId } });

  return { navigateToPage, openDj };
}
