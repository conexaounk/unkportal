import { createFileRoute } from "@tanstack/react-router";
import { StudioSection } from "@/features/artists/sections/StudioSection";
import { studioQuery } from "@/features/artists/hooks/useStudio";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/artistas/$intakeId/studio")({
  ssr: false,
  head: () => ({ meta: [{"title": "UNK Portal — Creative Studio do artista"}, {"name": "description", "content": "Materiais e produção criativa do projeto artístico."}, {"property": "og:title", "content": "UNK Portal — Creative Studio do artista"}, {"property": "og:description", "content": "Materiais e produção criativa do projeto artístico."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(studioQuery(params.intakeId)),
  pendingComponent: () => <p className="text-muted-foreground">Carregando Creative Studio…</p>,
  errorComponent: ({ error, reset }) => <div role="alert" className="space-y-3 text-destructive"><p>{error instanceof Error ? error.message : "Não foi possível carregar o Creative Studio."}</p><Button variant="outline" onClick={reset}>Tentar novamente</Button></div>,
  component: function Page() { const { intakeId } = Route.useParams(); return <StudioSection intakeId={intakeId} />; },
});
