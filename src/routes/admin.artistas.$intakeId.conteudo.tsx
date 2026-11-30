import { createFileRoute } from "@tanstack/react-router";
import { ContentSection } from "@/features/artists/sections/ContentSection";
import { contentQuery } from "@/features/artists/hooks/useContent";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/artistas/$intakeId/conteudo")({
  ssr: false,
  head: () => ({ meta: [{"title": "UNK Portal — Conteúdo do artista"}, {"name": "description", "content": "Planejamento de redes sociais do projeto artístico."}, {"property": "og:title", "content": "UNK Portal — Conteúdo do artista"}, {"property": "og:description", "content": "Planejamento de redes sociais do projeto artístico."}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(contentQuery(params.intakeId)),
  pendingComponent: () => <p className="text-muted-foreground">Carregando conteúdos…</p>,
  errorComponent: ({ error, reset }) => <div role="alert" className="space-y-3 text-destructive"><p>{error instanceof Error ? error.message : "Não foi possível carregar os conteúdos."}</p><Button variant="outline" onClick={reset}>Tentar novamente</Button></div>,
  component: function Page() { const { intakeId } = Route.useParams(); return <ContentSection intakeId={intakeId} />; },
});
