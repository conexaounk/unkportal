import { createFileRoute } from "@tanstack/react-router";
import { ProposalSection } from "@/features/artists/sections/ProposalSection";
import { proposalQuery } from "@/features/artists/hooks/useProposal";

export const Route = createFileRoute("/admin/artistas/$intakeId/proposta")({
  ssr: false,
  head: () => ({ meta: [{ title: "UNK Portal — Propostas do artista" }, { name: "description", content: "Propostas comerciais, versões, histórico e envio privado ao artista." }, { property: "og:title", content: "UNK Portal — Propostas do artista" }, { property: "og:description", content: "Propostas comerciais e histórico de versões da UNK Music." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(proposalQuery(params.intakeId)),
  pendingComponent: () => <p className="text-muted-foreground">Carregando propostas…</p>,
  errorComponent: ({ error }) => <p role="alert" className="text-destructive">{error instanceof Error ? error.message : "Não foi possível carregar a proposta."}</p>,
  component: function Page() { const { intakeId } = Route.useParams(); return <ProposalSection intakeId={intakeId} />; },
});
