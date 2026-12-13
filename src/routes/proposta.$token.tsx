import { createFileRoute } from "@tanstack/react-router";
import { publicProposalQuery } from "@/features/artists/hooks/usePublicProposal";
import { PublicProposal } from "@/features/artists/sections/PublicProposal";

export const Route = createFileRoute("/proposta/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "UNK Music — Proposta privada" },
      {
        name: "description",
        content: "Confira sua proposta comercial e envie sua decisão à UNK Music.",
      },
      { property: "og:title", content: "UNK Music — Proposta privada" },
      {
        property: "og:description",
        content: "Proposta comercial personalizada para seu projeto artístico.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(publicProposalQuery(params.token)),
  pendingComponent: () => <p className="p-8 text-foreground">Carregando proposta…</p>,
  errorComponent: ({ error }) => (
    <main className="min-h-dvh bg-background p-8 text-foreground">
      <h1 className="text-xl font-semibold">Proposta indisponível</h1>
      <p role="alert" className="mt-3">
        {error instanceof Error ? error.message : "Não foi possível carregar a proposta."}
      </p>
    </main>
  ),
  component: function Page() {
    const { token } = Route.useParams();
    return <PublicProposal token={token} />;
  },
});
