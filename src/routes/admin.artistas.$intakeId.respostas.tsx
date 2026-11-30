import { createFileRoute } from "@tanstack/react-router";
import { AnswersSection } from "@/features/artists/sections/AnswersSection";
import { answersQuery } from "@/features/artists/hooks/useAnswers";

export const Route = createFileRoute("/admin/artistas/$intakeId/respostas")({
  ssr: false,
  head: () => ({ meta: [{ title: "UNK Portal — Respostas do artista" }, { name: "description", content: "Questionário, referências e resumo personalizado para o dossiê do artista." }, { property: "og:title", content: "UNK Portal — Respostas do artista" }, { property: "og:description", content: "Questionário e referências para a direção artística." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(answersQuery(params.intakeId)),
  pendingComponent: () => <p className="text-muted-foreground">Carregando respostas…</p>,
  errorComponent: ({ error }) => <p role="alert" className="text-destructive">{error instanceof Error ? error.message : "Não foi possível carregar as respostas."}</p>,
  component: function Page() { const { intakeId } = Route.useParams(); return <AnswersSection intakeId={intakeId} />; },
});
