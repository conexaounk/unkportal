import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CircleDollarSign } from "lucide-react";
import { artistsQuery } from "../hooks/useArtists";
import { journeySteps } from "../lib/journey";
import { intakeStatusLabels } from "../lib/types";
import { Section } from "../components/Section";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";

const nextStep = [
  "Aguardar o artista responder o pré-cadastro.",
  "Ler as respostas e montar a proposta comercial.",
  "Acompanhar a resposta do artista à proposta.",
  "Conferir o pagamento e ativar o contrato.",
  "Liberar o portal: dossiê, studio e conteúdo.",
  "Manter dossiê, studio e conteúdo atualizados.",
];

export function SummarySection({ intakeId }: { intakeId: string }) {
  const { data } = useSuspenseQuery(artistsQuery);
  const a = data.find((x) => x.id === intakeId);
  if (!a) return null;
  const rows: [string, string][] = [
    ["Etapa da jornada", journeySteps[a.stage]],
    ["Pré-cadastro", intakeStatusLabels[a.status] ?? a.status],
    ["Respondido em", formatDate(a.submitted_at)],
    [
      "Proposta",
      a.proposal
        ? `${a.proposal.title} · v${a.proposal.version} · ${formatCurrency(Number(a.proposal.total))}`
        : "Ainda não criada",
    ],
    [
      "Contrato",
      a.contract
        ? `${a.contract.status} · ${formatDate(a.contract.starts_on)} até ${formatDate(a.contract.ends_on)}`
        : "Sem contrato",
    ],
  ];
  return (
    <div className="space-y-4">
      <Section title="Próximo passo" description={nextStep[a.stage]}>
        {a.stage === 3 && !a.contract && (
          <Button asChild size="sm">
            <Link to="/admin/artistas/$intakeId/contrato" params={{ intakeId }}>
              <CircleDollarSign size={15} className="mr-2" />
              Confirmar pagamento
            </Link>
          </Button>
        )}
      </Section>
      <Section title="Resumo">
        <dl className="grid gap-3 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/10 bg-white/[.04] p-3">
              <dt className="text-xs uppercase tracking-wide text-slate-500">{k}</dt>
              <dd className="mt-1 text-sm text-slate-200">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>
    </div>
  );
}
