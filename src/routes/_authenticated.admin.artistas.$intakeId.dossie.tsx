import { createFileRoute } from "@tanstack/react-router";
import { DossierSection, type DossierTab } from "@/features/artists/sections/DossierSection";

const validTabs = new Set<DossierTab>(["generate", "edit", "preview"]);

export const Route = createFileRoute("/_authenticated/admin/artistas/$intakeId/dossie")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "UNK Portal — Dossiê do artista" },
      { name: "description", content: "Direção de marca e identidade do projeto artístico." },
      { property: "og:title", content: "UNK Portal — Dossiê do artista" },
      {
        property: "og:description",
        content: "Direção de marca e identidade do projeto artístico.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { tab?: DossierTab } => {
    const raw = typeof search.tab === "string" ? (search.tab as DossierTab) : undefined;
    return raw && validTabs.has(raw) ? { tab: raw } : {};
  },
  pendingComponent: () => <p className="text-muted-foreground">Carregando dossiê…</p>,
  errorComponent: ({ error }) => (
    <p role="alert" className="text-destructive">
      {error instanceof Error ? error.message : "Não foi possível carregar o dossiê."}
    </p>
  ),
  component: function Page() {
    const { intakeId } = Route.useParams();
    const { tab } = Route.useSearch();
    return <DossierSection intakeId={intakeId} initialTab={tab ?? "generate"} />;
  },
});
